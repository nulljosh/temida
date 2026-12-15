import SwiftUI

private struct Badge {
    let text: String
    let color: Color
    let tilt: Double
}

struct CoverHeaderView: View {
    @EnvironmentObject private var store: Store

    var body: some View {
        VStack(alignment: .leading, spacing: 12) {
            if !caption.isEmpty {
                Text(verbatim: caption)
                    .font(.footnote)
                    .foregroundStyle(.secondary)
                    .fixedSize(horizontal: false, vertical: true)
            }

            titleText
                .font(.temidaHeadline(28))
                .fixedSize(horizontal: false, vertical: true)
                .accessibilityAddTraits(.isHeader)

            if !sub.isEmpty {
                Text(sub)
                    .font(.body)
                    .foregroundStyle(.secondary)
                    .fixedSize(horizontal: false, vertical: true)
            }

            HStack(spacing: 8) {
                ForEach(Array(badges.prefix(2).enumerated()), id: \.offset) { _, b in
                    Text(b.text)
                        .font(.footnote.weight(.medium))
                        .foregroundStyle(b.color)
                        .padding(.horizontal, 10)
                        .padding(.vertical, 4)
                        .background(b.color.opacity(0.1), in: Capsule())
                }
            }

            if !metaRows.isEmpty {
                Divider().padding(.vertical, 4)
                LazyVGrid(columns: [GridItem(.adaptive(minimum: 140), alignment: .leading)], alignment: .leading, spacing: 12) {
                    ForEach(metaRows, id: \.0) { k, v in
                        VStack(alignment: .leading, spacing: 2) {
                            Text(k).font(.caption).foregroundStyle(.secondary)
                            Text(v).font(.subheadline)
                        }
                    }
                }
            }
        }
        .frame(maxWidth: .infinity, alignment: .leading)
        .padding(20)
        .background(.regularMaterial, in: RoundedRectangle(cornerRadius: 20))
        .accessibilityElement(children: .combine)
    }

    private var titleText: Text {
        let c = frag(store.activeCase).cover
        guard let c else { return Text(verbatim: briefTitle.isEmpty ? store.activeCase.rawValue : briefTitle) }
        return Text(c.l) + Text(verbatim: " v. ").italic().foregroundColor(.secondary) + Text(c.r)
    }

    // Eyebrow and badges ("first|second") come from fragment prose, never from source.
    private var eyebrow: String { frag(store.activeCase).prose["eyebrow"] ?? "" }

    /// The case number shows only where there is more than one case to tell apart, and never when it is already the title.
    private var caption: String {
        let numbered = CaseID.shown.count > 1 && (frag(store.activeCase).cover != nil || !briefTitle.isEmpty)
        return [numbered ? store.activeCase.rawValue : "", eyebrow].filter { !$0.isEmpty }.joined(separator: " · ")
    }

    private var sub: String { frag(store.activeCase).blurb }

    private var badges: [Badge] {
        (frag(store.activeCase).prose["badges"] ?? "").split(separator: "|").enumerated().map { i, t in
            Badge(text: String(t), color: i == 0 ? .briefDanger : .briefAccent, tilt: 0)
        }
    }

    private var metaRows: [(String, String)] {
        frag(store.activeCase).meta.map { ($0.k, $0.v) }
    }
}
