import SwiftUI

extension Store {
    @MainActor var checklist: [ChecklistItem] {
        switch activeCase {
        case .rcmp:   return caseChecklist
        case .family: return familyCaseChecklist
        case .muni:   return muniCaseChecklist
        case .bylaw:  return bylawCaseChecklist
        }
    }
    /// "Now" before "soon", as the Tasks tab lists them.
    @MainActor var openSteps: [ChecklistItem] {
        checklist.filter { !completedItems.contains($0.id) }.sorted { ($0.priority == .now ? 0 : 1) < ($1.priority == .now ? 0 : 1) }
    }
}

/// The next three things to do, near the top of the Case tab: calls first, then steps. Nothing left, no card.
struct WhatsNextView: View {
    @EnvironmentObject private var store: Store
    @State private var calling: CallToMake?

    var body: some View {
        let calls = Array(store.calls.filter { !store.isDone($0) }.prefix(2))
        let steps = Array(store.openSteps.prefix(3 - calls.count))
        if !(calls.isEmpty && steps.isEmpty) {
            VStack(alignment: .leading, spacing: 4) {
                Text("What's next")
                    .font(.temidaText(13).weight(.bold))
                    .foregroundStyle(.secondary)
                    .accessibilityAddTraits(.isHeader)
                ForEach(calls) { call in
                    row(tick: { await store.saveCall(call, done: true, notes: store.callNotes[call.key] ?? "") }) {
                        Button { calling = call } label: {
                            HStack {
                                Text("Call \(call.name)").multilineTextAlignment(.leading)
                                Spacer(minLength: 8)
                                Image(systemName: "chevron.right").font(.footnote.weight(.semibold)).foregroundStyle(.tertiary).accessibilityHidden(true)
                            }
                            .frame(minHeight: 44)
                            .contentShape(Rectangle())
                        }
                        .buttonStyle(.plain)
                    }
                }
                ForEach(steps) { step in
                    row(tick: { await store.toggleItem(step.id) }) {
                        Text(verbatim: step.label).frame(maxWidth: .infinity, minHeight: 44, alignment: .leading)
                    }
                }
            }
            .font(.temidaText(15))
            .padding(Spacing.mdPlus)
            .frame(maxWidth: .infinity, alignment: .leading)
            .temidaCard()
            .sheet(item: $calling) { CallSheet(call: $0) }
        }
    }

    private func row(tick: @escaping @MainActor () async -> Void, @ViewBuilder label: () -> some View) -> some View {
        HStack(spacing: 8) {
            Button { Task { await tick() } } label: {
                Image(systemName: "circle").font(.title3).foregroundStyle(.secondary)
                    .frame(width: 44, height: 44, alignment: .leading).contentShape(Rectangle())
            }
            .buttonStyle(.plain)
            .accessibilityLabel("Mark done")
            label()
        }
    }
}
