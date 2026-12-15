import SwiftUI

// The look of the landing page (web/engrave.js, web/hero.css): a slate field with fine ruled lines that form hills.
// Shared by iOS and macOS. Colours are the web tokens.

extension Color {
    /// Large slate areas: --slate-800, and --slate-950 in the dark.
    static let slateField = Color(light: Color(red: 0.133, green: 0.216, blue: 0.373), dark: Color(red: 0.082, green: 0.133, blue: 0.247))
    /// Lines and second-tone text on a slate field: --slate-200.
    static let slateLine = Color(red: 0.639, green: 0.749, blue: 0.918)
    /// Cards: --slate-50, and a quiet slate in the dark.
    static let card = Color(light: Color(red: 0.945, green: 0.961, blue: 0.988), dark: Color(red: 0.086, green: 0.118, blue: 0.188))
    /// Text on a control filled with `brandSlate`: white, and near black on the light blue of dark mode.
    static let onSlate = Color(light: .white, dark: Color(red: 0.043, green: 0.071, blue: 0.125))
}

/// Hills made of ruled lines. `shift` is how far the field has scrolled, 0 to 1: far lines lag, near ones keep up.
struct EngravedHills: View {
    var shift: CGFloat = 0

    private nonisolated static let hills: [(x: CGFloat, w: CGFloat, h: CGFloat)] = [(0.14, 0.16, 0.52), (0.36, 0.11, 0.34), (0.62, 0.17, 0.60), (0.86, 0.13, 0.44), (1.02, 0.10, 0.30)]
    private nonisolated static func height(_ x: CGFloat) -> CGFloat {
        hills.reduce(0) { sum, k in let d = (x - k.x) / k.w; return sum + k.h * exp(-d * d / 2) }
    }

    var body: some View {
        Canvas { context, size in
            let rows = max(8, Int(size.height / 9)), step: CGFloat = 5, count = Int(size.width / step) + 3, top = size.height * 0.3
            var floor = [CGFloat](repeating: size.height + 4, count: count) // front to back: a line behind a hill is not drawn
            for i in stride(from: rows - 1, through: 0, by: -1) {
                let t = CGFloat(i) / CGFloat(rows - 1), far = 1 - t
                let base = top + (size.height - top) * pow(t, 1.15) + 6 + shift * size.height * 0.4 * far
                let rise = size.height * 0.42 * pow(far, 1.3)
                var path = Path(), up = false
                for k in 0..<count {
                    let x = CGFloat(k) * step, u = x / size.width
                    let y = base - Self.height(u + far * 0.05 + shift * far * 0.06) * rise - sin(u * 22 + CGFloat(i) * 0.5) * 1.6 * far
                    if y < floor[k] {
                        if up { path.addLine(to: CGPoint(x: x, y: y)) } else { path.move(to: CGPoint(x: x, y: y)) }
                        floor[k] = y
                        up = true
                    } else { up = false }
                }
                context.stroke(path, with: .color(.slateLine.opacity(0.14 + 0.26 * t)), lineWidth: 1)
            }
        }
        .accessibilityHidden(true)
        .allowsHitTesting(false)
    }
}

/// The slate field with its hills, moving in depth as it scrolls off the top. Still under Reduce Motion.
private struct SlateField: View {
    @Environment(\.accessibilityReduceMotion) private var reduceMotion

    var body: some View {
        GeometryReader { geo in
            let gone = -geo.frame(in: .global).minY + 160 // about where the first card rests under the title
            EngravedHills(shift: reduceMotion ? 0 : min(1, max(0, gone / max(1, geo.size.height))))
        }
        .background(Color.slateField)
    }
}

extension View {
    /// The header panel of the landing page: slate, engraved, white text.
    func slatePanel(cornerRadius: CGFloat = 28) -> some View {
        foregroundStyle(.white)
            .background { SlateField() }
            .clipShape(RoundedRectangle(cornerRadius: cornerRadius, style: .continuous))
    }

    /// Every card in the app.
    func temidaCard(_ cornerRadius: CGFloat = 20) -> some View {
        background(Color.card, in: RoundedRectangle(cornerRadius: cornerRadius, style: .continuous))
    }
}
