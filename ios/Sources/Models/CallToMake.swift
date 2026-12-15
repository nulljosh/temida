import Foundation

/// A call to make, read from a file titled "Call 3: Name, 604-555-0100 (note)". Lines starting SAY, ASK or WHY become
/// headings. The web reads the same files the same way (web/calls.js). No UIKit, so tests/main.swift compiles it.
struct CallToMake: Identifiable, Equatable {
    enum Part: Equatable { case plain, why, say, ask }

    let number: Int
    let key: String // the row in brief_lawyer_status
    let name: String
    let phone: String
    let note: String
    let text: String
    var id: String { key }

    init?(title: String, text: String) {
        guard let head = title.range(of: #"^call \d+: *"#, options: [.regularExpression, .caseInsensitive]),
              let number = Int(title[head].filter(\.isNumber)) else { return nil }
        var rest = String(title[head.upperBound...])
        var note = ""
        if let r = rest.range(of: #"\([^()]*\)\s*$"#, options: .regularExpression) {
            note = rest[r].trimmingCharacters(in: CharacterSet(charactersIn: "() "))
            rest.removeSubrange(r)
        }
        var phone = ""
        if let r = rest.range(of: #"(\+?1[-. ])?\(?\d{3}\)?[-. ]\d{3}[-. ]\d{4}"#, options: .regularExpression) {
            phone = String(rest[r])
            rest.removeSubrange(r)
        }
        let name = rest.trimmingCharacters(in: CharacterSet(charactersIn: ", "))
        guard !name.isEmpty else { return nil }
        self.number = number
        self.key = "call:" + title
        self.name = name
        self.phone = phone
        self.note = note
        self.text = text
    }

    var telephone: URL? { phone.isEmpty ? nil : URL(string: "tel:" + phone.filter { $0.isNumber || $0 == "+" }) }

    /// The file in parts. Text before the first label has no heading.
    var parts: [(part: Part, text: String)] {
        var out: [(part: Part, text: String)] = [(.plain, "")]
        for line in text.components(separatedBy: "\n") {
            if let r = line.range(of: #"^(SAY|ASK|WHY)[A-Z ]*:\s*"#, options: .regularExpression) {
                let part: Part = line.hasPrefix("SAY") ? .say : line.hasPrefix("ASK") ? .ask : .why
                out.append((part, String(line[r.upperBound...])))
            } else {
                out[out.count - 1].text += (out[out.count - 1].text.isEmpty ? "" : "\n") + line
            }
        }
        return out.map { ($0.part, $0.text.trimmingCharacters(in: .whitespacesAndNewlines)) }.filter { !$0.text.isEmpty }
    }
}
