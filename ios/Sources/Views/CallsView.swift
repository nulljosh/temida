import SwiftUI

/// The calls to make, at the top of Tasks. Tap one for the script; the circle checks it off.
struct CallRows: View {
    @EnvironmentObject private var store: Store
    @Binding var open: CallToMake? // the screen owns the sheet: one on a Section goes to every row, and none opens

    var body: some View {
        Section {
            ForEach(store.calls) { call in row(call) }
        } header: {
            Text("Calls")
        }
    }

    private func row(_ call: CallToMake) -> some View {
        let done = store.isDone(call)
        return HStack(spacing: 12) {
            Button {
                Task { await store.saveCall(call, done: !done, notes: store.callNotes[call.key] ?? "") }
            } label: {
                Image(systemName: done ? "checkmark.circle.fill" : "circle")
                    .font(.title3)
                    .foregroundStyle(done ? Color.brandSlate : .secondary)
                    .frame(minWidth: 44, minHeight: 44)
                    .contentShape(Rectangle())
            }
            .buttonStyle(.plain)
            .accessibilityLabel(done ? LocalizedStringKey("Mark not done") : LocalizedStringKey("Mark done"))

            Button { open = call } label: {
                HStack {
                    VStack(alignment: .leading, spacing: 2) {
                        Text(verbatim: call.name).foregroundStyle(done ? .secondary : .primary).strikethrough(done)
                        let detail = [call.phone, call.note].filter { !$0.isEmpty }.joined(separator: " · ")
                        if !detail.isEmpty { Text(verbatim: detail).font(.footnote).foregroundStyle(.secondary) }
                    }
                    Spacer(minLength: 8)
                    Image(systemName: "chevron.right").font(.footnote.weight(.semibold)).foregroundStyle(.tertiary).accessibilityHidden(true)
                }
                .frame(minHeight: 44)
                .contentShape(Rectangle())
            }
            .buttonStyle(.plain)
        }
    }
}

/// One call: who, the number, what to say and ask, and room for notes. Closing keeps the notes.
struct CallSheet: View {
    let call: CallToMake
    @EnvironmentObject private var store: Store
    @Environment(\.dismiss) private var dismiss
    @Environment(\.openURL) private var openURL
    @State private var notes = ""
    @State private var failed = false
    @State private var saving = false
    private var done: Bool { store.isDone(call) }

    var body: some View {
        NavigationStack {
            Form {
                if let url = call.telephone {
                    Section {
                        Button { openURL(url) } label: { Label { Text(verbatim: call.phone) } icon: { Image(systemName: "phone.fill") } }
                            .buttonStyle(Capsule48(prominent: true))
                            .listRowInsets(EdgeInsets())
                            .listRowBackground(Color.clear)
                    } footer: {
                        if !call.note.isEmpty { Text(verbatim: call.note) }
                    }
                }
                ForEach(Array(call.parts.enumerated()), id: \.offset) { _, part in
                    Section { Text(verbatim: part.text).textSelection(.enabled) } header: { heading(part.part) }
                }
                Section("Notes from the call") {
                    TextField("Notes from the call", text: $notes, axis: .vertical).lineLimit(3...10).labelsHidden()
                }
                if failed { Text("That did not save. Check your connection and try again.").foregroundStyle(.red) }
            }
            .navigationTitle(Text(verbatim: call.name))
            #if os(iOS)
            .navigationBarTitleDisplayMode(.inline)
            #endif
            .toolbar {
                ToolbarItem(placement: .cancellationAction) { Button("Close") { save(done: done) }.disabled(saving) }
                ToolbarItem(placement: .confirmationAction) {
                    Button(done ? LocalizedStringKey("Not done yet") : LocalizedStringKey("Mark as done")) { save(done: !done) }.disabled(saving)
                }
            }
        }
        .macSheet()
        .interactiveDismissDisabled(notes != (store.callNotes[call.key] ?? "")) // a swipe must not lose notes
        .onAppear { notes = store.callNotes[call.key] ?? "" }
    }

    @ViewBuilder private func heading(_ part: CallToMake.Part) -> some View {
        switch part {
        case .plain: EmptyView()
        case .why: Text("Why them")
        case .say: Text("What to say")
        case .ask: Text("What to ask")
        }
    }

    private func save(done: Bool) {
        let text = notes.trimmingCharacters(in: .whitespacesAndNewlines)
        if done == self.done && text == (store.callNotes[call.key] ?? "") { dismiss(); return }
        saving = true
        Task {
            failed = !(await store.saveCall(call, done: done, notes: text))
            saving = false
            if !failed { dismiss() }
        }
    }
}
