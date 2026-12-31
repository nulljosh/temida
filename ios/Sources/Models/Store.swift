import AuthenticationServices
import CryptoKit
#if os(iOS)
import LocalAuthentication
#endif
import SwiftUI

// One Store for iOS and macOS, on jaybulb-api (API.swift) like the web app: edit anywhere, see it everywhere.

// MARK: - DB row types

private struct CaseDataValueRow: Decodable {
    let value: CaseDataDTO
}

struct BriefJournalRow: Decodable {
    let date: String
    let text: String
}

struct BriefDocumentRow: Decodable {
    let date: String
    let title: String
    let text: String
}

struct BriefChecklistRow: Decodable {
    let item_index: Int
    let completed: Bool
}

struct BriefLawyerRow: Decodable {
    let lawyer_id: String
    let status: String
    let notes: String?
}

// MARK: - Write payloads

private struct JournalUpsert: Encodable {
    let user_id: String; let date: String; let text: String
}
private struct DocumentUpsert: Encodable {
    let user_id: String; let date: String; let title: String; let text: String
}
private struct ChecklistUpsert: Encodable {
    let user_id: String; let item_index: Int; let completed: Bool
}
private struct CallUpsert: Encodable {
    let user_id: String; let lawyer_id: String; let status: String; let notes: String
}
private struct LawyerUpsert: Encodable {
    let user_id: String; let lawyer_id: String; let status: String
}

enum AuthStep { case email, password }

// MARK: - Store

@MainActor
final class Store: ObservableObject {
    @Published var needsSignIn = true
    #if os(iOS)
    @Published var biometricLocked = true
    #else
    @Published var biometricLocked = false
    #endif
    @Published var authStep: AuthStep = .email
    @Published var signInError: String?
    @Published var signInNotice: String?
    @Published var activeCase: CaseID = .rcmp
    @Published private(set) var journalEntries: [JournalEntry] = []
    @Published private(set) var documentEntries: [DocumentEntry] = []
    @Published private(set) var completedItems: Set<Int> = []
    @Published private(set) var lawyerStatuses: [String: String] = [:]
    @Published private(set) var callNotes: [String: String] = [:]
    @Published var accountActionError: String?
    /// Case content lives in plain globals SwiftUI cannot observe; bumping this after a load
    /// rebuilds the views that read them (ContentView keys on it).
    @Published private(set) var revision = 0

    let api = API.shared
    var email: String? { api.email }
    var userId: String? { api.userId }

    /// user_metadata: full_name, avatar_url (an uploaded photo) or avatar_seed (a generated one).
    @Published private(set) var profile: [String: String] = [:]
    var displayName: String { profile["full_name"].flatMap { $0.isEmpty ? nil : $0 } ?? email ?? "Signed in" }

    let statusCycle = ["none", "voicemail", "emailed", "callback", "retained"]
    let statusLabel: [String: String] = [
        "none": "Not contacted", "voicemail": "Voicemail left",
        "emailed": "Email sent", "callback": "Callback received", "retained": "Retained"
    ]

    init() {}

    // MARK: Session

    /// `launching` stays on until we know where to land, so sign-in and onboarding never flash.
    @MainActor func checkSession() async {
        let started = Date()
        UserDefaults.standard.set(true, forKey: Self.splashKey)
        defer { launching = false; showSplash = false }
        #if DEBUG
        if loadDemo() { return }
        #endif
        if await api.refresh() {
            needsSignIn = false
            async let load: Void = loadAll()
            await authenticateWithBiometrics()
            await load
        } else {
            needsSignIn = true
            biometricLocked = false
            if api.hasSavedSession { signInNotice = String(localized: "Can't reach Temida right now. Your login is saved, so open the app again when you're back online.") }
        }
        let rest = 0.9 - Date().timeIntervalSince(started) // let the splash animation finish
        if showSplash, rest > 0 { try? await Task.sleep(for: .seconds(rest)) }
    }

    /// A launch with no connection lands on sign-in with the login still saved, so try it again on
    /// coming back to the app. Nothing on screen changes unless it works.
    @MainActor func retrySavedSession() async {
        guard !launching, needsSignIn, api.hasSavedSession else { return }
        guard await api.refresh() else {
            if !api.hasSavedSession { signInNotice = nil } // refused: the login is no longer saved
            return
        }
        guard needsSignIn else { return } // signed in by hand while this was waiting
        launching = true
        needsSignIn = false
        signInNotice = nil
        #if os(iOS)
        biometricLocked = true // same Face ID check as a normal launch
        #endif
        async let load: Void = loadAll()
        await authenticateWithBiometrics()
        await load
        launching = false
    }

    /// Every successful sign-in path ends here.
    @MainActor private func signedIn() async {
        launching = true
        needsSignIn = false
        biometricLocked = false
        await loadAll()
        launching = false
    }

    // MARK: Onboarding: welcome, name, first brief. Shown once, to accounts with no brief yet.

    @Published var launching = true
    /// The animated splash is for the first launch on this device. After that `launching` shows a plain background.
    @Published private(set) var showSplash = !UserDefaults.standard.bool(forKey: splashKey)
    private static let splashKey = "splashSeen"
    @Published private(set) var hasBrief = false
    @Published private var profileLoaded = false
    @Published private var casesChecked = false
    @Published private var onboardingDone = false
    #if DEBUG
    /// `-forceOnboarding` shows the flow on any account and writes nothing.
    static let forceOnboarding = CommandLine.arguments.contains("-forceOnboarding")
    #else
    static let forceOnboarding = false
    #endif

    var needsOnboarding: Bool {
        guard !onboardingDone else { return false }
        if Self.forceOnboarding { return true }
        return profileLoaded && casesChecked && profile["onboarded"] == nil && !hasBrief
    }

    @MainActor func finishOnboarding(name: String, briefTitle: String) async {
        #if os(iOS)
        UserDefaults.standard.set(whatsNewVersion, forKey: "whats_new_seen_version") // new accounts skip What's New
        #endif
        guard !Self.forceOnboarding else { onboardingDone = true; return }
        await saveName(name)
        let title = briefTitle.trimmingCharacters(in: .whitespacesAndNewlines)
        if !title.isEmpty, let uid = userId {
            do {
                try await api.upsert("brief_data", json: ["user_id": uid, "key": "cases", "value": Self.emptyBrief(title)])
                await loadCaseData()
            } catch { accountActionError = error.localizedDescription }
        }
        rememberOnboarded() // even if the flag fails to save, the flow never comes back on this device
        await saveProfile(["onboarded": "1"])
        onboardingDone = true
    }

    /// Accounts that finished onboarding on this device, by user id, so another new account still gets it.
    private static let onboardedKey = "onboardedUsers"
    private var onboardedHere: Bool {
        userId.map { (UserDefaults.standard.stringArray(forKey: Self.onboardedKey) ?? []).contains($0) } ?? false
    }
    private func rememberOnboarded() {
        guard let userId, !onboardedHere else { return }
        UserDefaults.standard.set((UserDefaults.standard.stringArray(forKey: Self.onboardedKey) ?? []) + [userId], forKey: Self.onboardedKey)
    }

    @MainActor private func attempt(_ work: () async throws -> Void) async {
        signInError = nil
        signInNotice = nil
        do { try await work() } catch { signInError = error.localizedDescription }
    }

    // MARK: Face ID (iPhone only)

    private let biometricCooldown: Double = 4 * 3600

    @MainActor func authenticateWithBiometrics() async {
        #if os(iOS)
        let last = UserDefaults.standard.double(forKey: "brief.lastBiometricAuth")
        if Date().timeIntervalSince1970 - last < biometricCooldown {
            biometricLocked = false
            return
        }
        let ctx = LAContext()
        var error: NSError?
        guard ctx.canEvaluatePolicy(.deviceOwnerAuthenticationWithBiometrics, error: &error) else {
            biometricLocked = false
            return
        }
        let success = (try? await ctx.evaluatePolicy(
            .deviceOwnerAuthenticationWithBiometrics,
            localizedReason: String(localized: "Unlock Temida")
        )) ?? false
        if success {
            biometricLocked = false
            UserDefaults.standard.set(Date().timeIntervalSince1970, forKey: "brief.lastBiometricAuth")
        }
        #else
        biometricLocked = false
        #endif
    }

    // MARK: Email and password

    @MainActor func confirmEmail(email: String) {
        guard !email.isEmpty else { return }
        authStep = .password
        signInError = nil
    }

    @MainActor func resetAuthStep() {
        authStep = .email
        signInError = nil
    }

    @MainActor func signIn(email: String, password: String) async {
        await attempt {
            try await api.signIn(email: email, password: password)
            await signedIn()
        }
    }

    @MainActor func signUp(email: String, password: String) async {
        await attempt {
            try await api.signUp(email: email, password: password)
            signInNotice = String(localized: "Check your email to confirm your account, then sign in.")
        }
    }

    /// Sends a reset link; the link opens the web app, where the new password is chosen.
    /// Answers the same whether or not the address has an account.
    @MainActor func resetPassword(for address: String? = nil) async -> Bool {
        guard let target = address ?? email, !target.isEmpty else { return false }
        return (try? await api.recover(email: target)) != nil
    }

    // MARK: Sign in with Apple

    private var issuedNonces: [String] = []

    @MainActor func prepareAppleRequest(_ request: ASAuthorizationAppleIDRequest) {
        let nonce = Self.randomNonce()
        issuedNonces = Array((issuedNonces + [nonce]).suffix(5))
        request.requestedScopes = [.fullName, .email]
        request.nonce = Self.hashed(nonce)
    }

    @MainActor func signInWithApple(result: Result<ASAuthorization, Error>) async {
        if case .failure(let e) = result, (e as? ASAuthorizationError)?.code == .canceled { return } // closing Apple's sheet is a choice
        await attempt {
            guard let cred = try result.get().credential as? ASAuthorizationAppleIDCredential,
                  let tokenData = cred.identityToken,
                  let token = String(data: tokenData, encoding: .utf8),
                  let nonce = Self.rawNonce(for: token, among: issuedNonces) else { throw URLError(.userAuthenticationRequired) }
            try await api.signIn(provider: "apple", idToken: token, nonce: nonce)
            issuedNonces = []
            // Apple shares the name only on the first sign-in; keep it as the profile name.
            let name = PersonNameComponentsFormatter().string(from: cred.fullName ?? .init())
            if !name.isEmpty { try? await api.updateProfile(["full_name": name]) }
            await signedIn()
        }
    }

    // MARK: Google (the view runs the web sheet; see SignInView)

    var googleURL: URL { api.googleURL() }
    static var googleScheme: String { API.googleScheme }

    @MainActor func finishGoogle(_ callback: URL) async {
        await attempt {
            try await api.finishGoogle(callback)
            await signedIn()
        }
    }

    static func randomNonce(length: Int = 32) -> String {
        let charset = Array("0123456789ABCDEFGHIJKLMNOPQRSTUVXYZabcdefghijklmnopqrstuvwxyz-._")
        var bytes = [UInt8](repeating: 0, count: length)
        // ponytail: if SecRandomCopyBytes fails, plain random is fine for a per-request nonce
        if SecRandomCopyBytes(kSecRandomDefault, length, &bytes) != errSecSuccess {
            bytes = (0..<length).map { _ in UInt8.random(in: 0...255) }
        }
        return String(bytes.map { charset[Int($0) % charset.count] })
    }

    // MARK: Account

    @MainActor func signOut() async {
        await api.signOut()
        profile = [:]
        profileLoaded = false; casesChecked = false; hasBrief = false; onboardingDone = false
        needsSignIn = true
        #if os(iOS)
        biometricLocked = true
        WatchLink.shared.send(summary: "", rows: [])
        #endif
        authStep = .email
    }

    @MainActor func deleteAccount() async -> Bool {
        accountActionError = nil
        do {
            try await api.deleteAccount()
            await signOut()
            return true
        } catch {
            accountActionError = error.localizedDescription
            return false
        }
    }

    // MARK: Profile

    @MainActor private func loadProfile() async {
        guard let p = try? await api.profile() else { return }
        if onboardedHere {
            onboardingDone = true
            if p["onboarded"] == nil { Task { try? await api.updateProfile(["onboarded": "1"]) } } // it failed to save last time
        }
        profile = p
        profileLoaded = true
    }

    @MainActor private func saveProfile(_ change: [String: String]) async {
        accountActionError = nil
        do {
            try await api.updateProfile(change)
            profile.merge(change) { $1 }
        } catch { accountActionError = error.localizedDescription }
    }

    @MainActor func saveName(_ name: String) async {
        let n = name.trimmingCharacters(in: .whitespacesAndNewlines)
        if n != (profile["full_name"] ?? "") { await saveProfile(["full_name": n]) }
    }

    /// A new pattern; clears any uploaded photo.
    @MainActor func generateAvatar() async {
        await saveProfile(["avatar_url": "", "avatar_seed": String(UInt32.random(in: 1...UInt32.max))])
    }

    @MainActor func removeAvatar() async { await saveProfile(["avatar_url": "", "avatar_seed": ""]) }

    @MainActor func uploadAvatar(_ image: Data) async {
        guard let jpeg = Self.avatarJPEG(image) else { accountActionError = String(localized: "That image could not be read."); return }
        do { await saveProfile(["avatar_url": try await api.uploadAvatar(jpeg)]) }
        catch { accountActionError = error.localizedDescription }
    }

    // MARK: Data

    /// Two rounds of parallel reads: profile and cases first (onboarding depends on them), then the rest.
    @MainActor func loadAll() async {
        async let profile: Void = loadProfile()
        async let cases: Void = loadCaseData()
        _ = await (profile, cases)
        async let journal: Void = loadJournal()
        async let documents: Void = loadDocuments()
        async let checklist: Void = loadChecklist()
        async let lawyers: Void = loadLawyerStatuses()
        _ = await (journal, documents, checklist, lawyers)
    }

    /// Private display content (party names, blurbs, risk/strategy prose) lives in
    /// the fragments row, separate from the structured case data. Failure here is
    /// non-fatal: the UI falls back to neutral placeholders.
    @MainActor private func loadFragments() async {
        guard let rows: [FragmentsValueRow] = try? await api.select("brief_data", "select=value&key=eq.fragments"),
              let row = rows.first else { return }
        caseFragments = row.value.native ?? [:]
    }

    @MainActor private func loadCaseData() async {
        await loadFragments()
        let rows: [CaseDataValueRow]
        do { rows = try await api.select("brief_data", "select=value&key=eq.cases") }
        catch { NSLog("[Temida] cases did not load: %@", String(describing: error)); return }
        casesChecked = true
        hasBrief = !rows.isEmpty
        guard let row = rows.first else { return }
        apply(row.value)
    }

    @MainActor func apply(_ dto: CaseDataDTO) {
        let b = dto.toBundle()

        briefTitle = b.title
        caseFacts = b.facts
        caseGrounds = b.grounds
        caseWitnesses = b.witnesses
        familyCaseWitnesses = b.familyWitnesses
        muniCaseWitnesses = b.muniWitnesses
        bylawCaseWitnesses = b.bylawWitnesses
        journalSeed = b.journalSeed
        caseChecklist = b.checklist
        caseLawyers = b.lawyers
        caseScenarios = b.scenarios
        damageHeads = b.damageHeads
        caseComparables = b.comparables
        caseTimeline = b.timeline
        callScript = b.callScript
        outreachEmail = b.outreachEmail

        familyCaseFacts = b.familyFacts
        familyCaseGrounds = b.familyGrounds
        familyCaseLawyers = b.familyLawyers
        familyCaseTimeline = b.familyTimeline
        familyCaseChecklist = b.familyChecklist
        familyCaseScenarios = b.familyScenarios
        familyDamageHeads = b.familyDamageHeads
        familyCallScript = b.familyCallScript
        familyOutreachEmail = b.familyOutreachEmail

        muniCaseFacts = b.muniFacts
        muniCaseGrounds = b.muniGrounds
        muniCaseLawyers = b.muniLawyers
        muniCaseTimeline = b.muniTimeline
        muniCaseChecklist = b.muniChecklist
        muniCaseScenarios = b.muniScenarios
        muniDamageHeads = b.muniDamageHeads
        muniCallScript = b.muniCallScript

        bylawCaseFacts = b.bylawFacts
        bylawCaseGrounds = b.bylawGrounds
        bylawCaseLawyers = b.bylawLawyers
        bylawCaseTimeline = b.bylawTimeline
        bylawCaseChecklist = b.bylawChecklist
        bylawCaseScenarios = b.bylawScenarios
        bylawDamageHeads = b.bylawDamageHeads
        bylawCallScript = b.bylawCallScript
        revision += 1
    }

    // MARK: Demo: `-demoFile <path>` or `-demoJSON <json>` (sandboxed Mac) loads a fictional brief, no network.

    #if DEBUG
    private struct DemoFile: Decodable {
        let profile: [String: String]
        let cases: CaseDataDTO
        let fragments: FragmentsValue
        let done: [Int]
        let documents: [DocumentEntry]?
    }

    @MainActor func loadDemo() -> Bool {
        let a = ProcessInfo.processInfo.arguments, i = a.firstIndex(of: "-demoJSON").map { $0 + 1 } // raw: UserDefaults reads `{` as a plist
        let inline = i.flatMap { a.indices.contains($0) ? a[$0] : nil }
        guard let path = inline ?? UserDefaults.standard.string(forKey: "demoFile") else { return false }
        do {
            let d = try JSONDecoder().decode(DemoFile.self, from: inline.map { Data($0.utf8) } ?? Data(contentsOf: URL(fileURLWithPath: path)))
            profile = d.profile
            caseFragments = d.fragments.native ?? [:]
            apply(d.cases)
            completedItems = Set(d.done)
            journalEntries = journalSeed.sorted { $0.date > $1.date }
            documentEntries = d.documents ?? []
            profileLoaded = true; casesChecked = true; hasBrief = true
            needsSignIn = false; biometricLocked = false
        } catch { NSLog("[Temida] demo file did not load: %@", String(describing: error)) }
        return true // a bad file still never falls through to the real account
    }
    #endif

    @MainActor private func loadJournal() async {
        let rows: [BriefJournalRow]? = try? await api.select("brief_journal", "order=date.desc")
        var map: [String: JournalEntry] = [:]
        journalSeed.forEach { map[$0.date] = $0 }
        (rows ?? []).forEach { map[$0.date] = JournalEntry(date: $0.date, text: $0.text) }
        journalEntries = map.values.sorted { $0.date > $1.date }
    }

    @MainActor func addJournalEntry(date: String, text: String) async {
        guard let uid = userId else { return }
        try? await api.upsert("brief_journal", JournalUpsert(user_id: uid, date: date, text: text))
        await loadJournal()
    }

    @MainActor func deleteJournalEntry(date: String) async {
        guard let uid = userId else { return }
        try? await api.delete("brief_journal", "user_id=\(API.eq(uid))&date=\(API.eq(date))")
        await loadJournal()
    }

    @MainActor private func loadDocuments() async {
        let rows: [BriefDocumentRow]? = try? await api.select("brief_documents", "order=date.desc")
        documentEntries = (rows ?? []).map { DocumentEntry(date: $0.date, title: $0.title, text: $0.text) }
    }

    @MainActor func addDocumentEntry(date: String, title: String, text: String) async {
        guard let uid = userId else { return }
        try? await api.insert("brief_documents", DocumentUpsert(user_id: uid, date: date, title: title, text: text))
        await loadDocuments()
    }

    @MainActor func deleteDocumentEntry(date: String, title: String) async {
        guard let uid = userId else { return }
        try? await api.delete("brief_documents", "user_id=\(API.eq(uid))&date=\(API.eq(date))&title=\(API.eq(title))")
        await loadDocuments()
    }

    @MainActor private func loadChecklist() async {
        let rows: [BriefChecklistRow]? = try? await api.select("brief_checklist")
        var done: Set<Int> = hasBrief ? [1, 8, 9, 10, 13, 201] : [] // seeded steps belong to the original brief only
        (rows ?? []).forEach { if $0.completed { done.insert($0.item_index) } else { done.remove($0.item_index) } }
        completedItems = done
    }

    @MainActor func toggleItem(_ index: Int) async {
        let nowDone = !completedItems.contains(index)
        if nowDone { completedItems.insert(index) } else { completedItems.remove(index) }
        guard let uid = userId else { return } // the demo has no account: the tick stays local
        try? await api.upsert("brief_checklist", ChecklistUpsert(user_id: uid, item_index: index, completed: nowDone))
    }

    @MainActor private func loadLawyerStatuses() async {
        let rows: [BriefLawyerRow]? = try? await api.select("brief_lawyer_status")
        var map: [String: String] = [:]
        var notes: [String: String] = [:]
        (rows ?? []).forEach { map[$0.lawyer_id] = $0.status; notes[$0.lawyer_id] = $0.notes }
        lawyerStatuses = map
        callNotes = notes
    }

    // MARK: Calls. A file titled "Call 3: Name, 604-555-0100 (note)" is a call to make. The web reads them the same way (calls.js).

    var calls: [CallToMake] { documentEntries.compactMap { CallToMake(title: $0.title, text: $0.text) }.sorted { $0.number < $1.number } }
    /// Files that are not calls.
    var plainDocuments: [DocumentEntry] { documentEntries.filter { CallToMake(title: $0.title, text: $0.text) == nil } }
    func isDone(_ call: CallToMake) -> Bool { lawyerStatuses[call.key] == "done" }

    /// False means it did not save and nothing changed.
    @discardableResult
    @MainActor func saveCall(_ call: CallToMake, done: Bool, notes: String) async -> Bool {
        let status = done ? "done" : "none"
        if let uid = userId { // the demo has no account: changes stay local
            do { try await api.upsert("brief_lawyer_status", CallUpsert(user_id: uid, lawyer_id: call.key, status: status, notes: notes)) }
            catch { return false }
        }
        lawyerStatuses[call.key] = status
        callNotes[call.key] = notes
        return true
    }

    @MainActor func cycleLawyerStatus(_ lawyerId: String) async {
        guard let uid = userId else { return }
        let cur = lawyerStatuses[lawyerId] ?? "none"
        let idx = statusCycle.firstIndex(of: cur) ?? 0
        let next = statusCycle[(idx + 1) % statusCycle.count]
        lawyerStatuses[lawyerId] = next
        try? await api.upsert("brief_lawyer_status", LawyerUpsert(user_id: uid, lawyer_id: lawyerId, status: next))
    }
}
