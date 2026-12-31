import QuickLook
import SwiftUI

struct CaseTabView: View {
    @EnvironmentObject private var store: Store
    @State private var expandedGround: String? = nil

    private var allFacts:  [CaseFact] {
        switch store.activeCase { case .rcmp: return caseFacts; case .family: return familyCaseFacts; case .muni: return muniCaseFacts; case .bylaw: return bylawCaseFacts }
    }
    private var allWitnesses: [Witness] {
        switch store.activeCase { case .rcmp: return caseWitnesses; case .family: return familyCaseWitnesses; case .muni: return muniCaseWitnesses; case .bylaw: return bylawCaseWitnesses }
    }
    private var allGrounds: [Ground] {
        switch store.activeCase { case .rcmp: return caseGrounds; case .family: return familyCaseGrounds; case .muni: return muniCaseGrounds; case .bylaw: return bylawCaseGrounds }
    }
    // v11: search the open case. Runs on the device only; nothing is sent anywhere.
    @State private var query = ""
    @State private var pdf: URL?
    @State private var pdfError: Int?
    private func hit(_ parts: String...) -> Bool { query.isEmpty || parts.contains { $0.localizedCaseInsensitiveContains(query) } }
    private var facts: [CaseFact] { allFacts.filter { hit($0.key, $0.value) } }
    private var witnesses: [Witness] { allWitnesses.filter { hit($0.name, $0.role, $0.statement) } }
    private var grounds: [Ground] { allGrounds.filter { hit($0.title, $0.section, $0.description) } }
    private var journalHit: Bool { query.isEmpty || store.journalEntries.contains { hit($0.text) } }
    private var pdfTitle: String { caseFragments.isEmpty && !briefTitle.isEmpty ? briefTitle : store.activeCase.title } // the owner keeps the case number

    var body: some View {
        NavigationStack {
            ScrollView {
                VStack(spacing: 20) {

                    if query.isEmpty { // a search shows only what matches
                        CoverHeaderView()
                        LimitationBannerView()
                        WhatsNextView()
                        ValueBeltView()
                        if store.activeCase == .muni { NoticeCardView() }
                    }

                    if !facts.isEmpty {
                        section("Facts") {
                            LazyVGrid(columns: [GridItem(.flexible()), GridItem(.flexible())], spacing: 14) {
                                ForEach(facts) { fact in
                                    VStack(alignment: .leading, spacing: 4) {
                                        Text(verbatim: fact.key)
                                            .font(.temidaText(13).weight(.medium))
                                            .foregroundStyle(.secondary)
                                        Text(verbatim: fact.value)
                                            .font(.temidaText(13).weight(.semibold))
                                            .fixedSize(horizontal: false, vertical: true)
                                    }
                                    .frame(maxWidth: .infinity, alignment: .leading)
                                    .accessibilityElement(children: .combine)
                                    .gridCellColumns(fact.fullWidth ? 2 : 1)
                                    .caseItemMenu(CaseItem(fact))
                                }
                            }
                            .padding(Spacing.mdPlus)
                            .temidaCard()
                        }
                    }

                    if !witnesses.isEmpty {
                        section("Witnesses") {
                            ForEach(witnesses) { WitnessCardView(witness: $0).caseItemMenu(CaseItem($0)) }
                        }
                    }

                    if !grounds.isEmpty {
                        section("Legal grounds") {
                            VStack(spacing: 6) {
                                ForEach(grounds) { GroundRowView(ground: $0, expandedId: $expandedGround).caseItemMenu(CaseItem($0)) }
                            }
                        }
                    }

                    if store.activeCase == .rcmp && journalHit {
                        section("Journal") {
                            JournalView(query: query)
                        }
                    }

                    if !query.isEmpty && facts.isEmpty && witnesses.isEmpty && grounds.isEmpty && !(store.activeCase == .rcmp && journalHit) {
                    EmptyState.search(text: query)
                } else if query.isEmpty && facts.isEmpty && witnesses.isEmpty && grounds.isEmpty && store.activeCase.timeline.isEmpty {
                        EmptyState("Nothing in this brief yet", systemImage: "doc.text",
                            description: Text("Use + to add a fact, a deadline, a witness or a ground."))
                    }
                }
                .padding(.horizontal, 16)
                .padding(.bottom, 32)
            }
            .navigationTitle("Case") // the cover below carries the name; party names never go in a title
            .searchable(text: $query, prompt: "Search this case")
            .toolbar {
            ToolbarItem(placement: .primaryAction) { AddToCaseMenu() }
            ToolbarItem(placement: .primaryAction) {
                Button("Share as PDF", systemImage: "square.and.arrow.up") {
                    do { pdf = try BriefPDF(title: pdfTitle, id: store.activeCase, facts: allFacts, witnesses: allWitnesses, grounds: allGrounds).write() }
                    catch { pdfError = (error as NSError).code }
                }
            }
            }
            .toolbarTitleMenu {
                if CaseID.shown.count > 1 { Picker("Case", selection: Binding(get: { store.activeCase }, set: { store.activeCase = $0 })) { ForEach(CaseID.shown) { Text($0.title).tag($0) } } }
            }
            .navigationBarTitleDisplayMode(.large)
            .quickLookPreview($pdf) // the finished pages, with the system's own share, print and save
            .alert("Something went wrong (\(pdfError ?? 0))", isPresented: Binding(get: { pdfError != nil }, set: { if !$0 { pdfError = nil } })) {}
        }
    }

    @ViewBuilder
    private func section<C: View>(_ label: LocalizedStringKey, @ViewBuilder content: () -> C) -> some View {
        VStack(alignment: .leading, spacing: 10) {
            Text(label).font(.temidaText(13).weight(.bold)).foregroundStyle(.secondary).accessibilityAddTraits(.isHeader)
                .padding(.horizontal, 4)
            content()
        }
    }
}
