import SwiftUI

// What macOS 13 lacks, in one place. iOS 17 and macOS 14 get the system version. Shared by iOS and macOS.

/// `ContentUnavailableView`, or the same layout drawn by hand on macOS 13.
struct EmptyState: View {
    private let title: Text
    private let systemImage: String
    private let detail: Text
    private var query: String?

    init(_ title: LocalizedStringKey, systemImage: String, description: Text) {
        self.title = Text(title)
        self.systemImage = systemImage
        detail = description
    }

    /// A search that found nothing.
    static func search(text: String) -> EmptyState {
        var state = EmptyState("No Results for “\(text)”", systemImage: "magnifyingglass",
                               description: Text("Check the spelling or try a new search."))
        state.query = text
        return state
    }

    var body: some View {
        if #available(iOS 17, macOS 14, *) {
            if let query {
                ContentUnavailableView.search(text: query)
            } else {
                ContentUnavailableView { Label { title } icon: { Image(systemName: systemImage) } } description: { detail }
            }
        } else {
            VStack(spacing: 8) {
                Image(systemName: systemImage).font(.system(size: 36)).foregroundStyle(.secondary).accessibilityHidden(true)
                title.font(.title2.weight(.bold))
                detail.foregroundStyle(.secondary)
            }
            .multilineTextAlignment(.center)
            .padding(24)
            .frame(maxWidth: .infinity, maxHeight: .infinity)
            .accessibilityElement(children: .combine)
        }
    }
}

extension View {
    /// `onChange(of:)` with the new value.
    @ViewBuilder
    func onNew<V: Equatable>(_ value: V, perform action: @escaping (V) -> Void) -> some View {
        if #available(iOS 17, macOS 14, *) {
            onChange(of: value) { _, new in action(new) }
        } else {
            onChange(of: value, perform: action)
        }
    }

    /// What a field holds, so the system can offer to fill it. macOS 13 has no such hint for these.
    @ViewBuilder
    func autofill(_ field: AutofillField) -> some View {
        if #available(iOS 17, macOS 14, *) {
            switch field {
            case .name: textContentType(.name)
            case .organizationName: textContentType(.organizationName)
            case .telephoneNumber: textContentType(.telephoneNumber)
            case .emailAddress: textContentType(.emailAddress)
            }
        } else { self }
    }

    /// A form sheet on the Mac has no size or margins of its own, so its fields touched the edges.
    @ViewBuilder
    func macSheet() -> some View {
        #if os(macOS)
        formStyle(.grouped).frame(minWidth: 440, minHeight: 380)
        #else
        self
        #endif
    }

    /// The success tap on a save. Nothing on macOS 13, where it does not exist.
    @ViewBuilder
    func successFeedback<T: Equatable>(trigger: T) -> some View {
        if #available(iOS 17, macOS 14, *) { sensoryFeedback(.success, trigger: trigger) } else { self }
    }
}

enum AutofillField { case name, organizationName, telephoneNumber, emailAddress }

/// `MainActor.assumeIsolated`, for a system callback that always arrives on the main thread.
func onMainActor<T: Sendable>(_ work: @MainActor () -> T) -> T {
    if #available(iOS 17, macOS 14, *) { return MainActor.assumeIsolated(work) }
    dispatchPrecondition(condition: .onQueue(.main))
    return withoutActuallyEscaping(work) { unsafeBitCast($0, to: (() -> T).self)() }
}
