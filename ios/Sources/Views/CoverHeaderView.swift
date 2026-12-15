import SwiftUI

private struct Badge {
    let text: String
    let solid: Bool
}

struct CoverHeaderView: View {
    @EnvironmentObject private var store: Store

    var body: some View {
        VStack(alignment: .leading, spacing: 12) {
            if !caption.isEmpty {
                Text(verbatim: caption)
                    .font(.footnote)
                    .foregroundStyle(.white.opacity(0.78))
                    .fixedSize(horizontal: false, vertical: true)
            }

            titleText
                .font(.temidaHeadline(34).bold())
                .fixedSize(horizontal: false, vertical: true)
                .accessibilityAddTraits(.isHeader)

            if !sub.isEmpty {
                Text(sub)
                    .font(.body)
                    .foregroundStyle(.white.opacity(0.78))
                    .fixedSize(horizontal: false, vertical: true)
            }

            HStack(spacing: 8) {
                ForEach(Array(badges.prefix(2).enumerated()), id: \.offset) { _, b in
                    Text(b.text)
                        .font(.footnote.weight(.medium))
                        .foregroundStyle(b.solid ? Color(red: 0.133, green: 0.216, blue: 0.373) : .white)
                        .padding(.horizontal, 12)
                        .padding(.vertical, 6)
                        .background(b.solid ? Color.white : .white.opacity(0.16), in: Capsule())
                }
            }

            if !metaRows.isEmpty {
                Rectangle().fill(.white.opacity(0.18)).frame(height: 1).padding(.vertical, 4)
                LazyVGrid(columns: [GridItem(.adaptive(minimum: 140), alignment: .leading)], alignment: .leading, spacing: 12) {
                    ForEach(metaRows, id: \.0) { k, v in
                        VStack(alignment: .leading, spacing: 2) {
                            Text(k).font(.caption).foregroundStyle(.white.opacity(0.78))
                            Text(v).font(.subheadline)
                        }
                    }
                }
            }
        }
        .frame(maxWidth: .infinity, alignment: .leading)
        .padding(24)
        .slatePanel()
        .accessibilityElement(children: .combine)
    }

    private var titleText: Text {
        let c = frag(store.activeCase).cover
        guard let c else { return Text(verbatim: briefTitle.isEmpty ? store.activeCase.rawValue : briefTitle) }
        return Text(c.l) + Text(verbatim: " v. ").foregroundColor(.slateLine) + Text(c.r)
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
            Badge(text: String(t), solid: i == 0)
        }
    }

    private var metaRows: [(String, String)] {
        frag(store.activeCase).meta.map { ($0.k, $0.v) }
    }
}
