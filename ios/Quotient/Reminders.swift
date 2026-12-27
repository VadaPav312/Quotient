import UserNotifications

/// Reminders for assigned work, made on the phone from the student's own list.
enum Reminders {
    static func clear() { UNUserNotificationCenter.current().removeAllPendingNotificationRequests() }

    static func set(_ items: [[String: Any]]) async {
        let center = UNUserNotificationCenter.current()
        clear()
        guard !items.isEmpty, (try? await center.requestAuthorization(options: [.alert, .sound])) == true else { return }
        for item in items.prefix(30) {
            guard let id = item["id"] as? String, let title = item["title"] as? String, let ms = item["due"] as? Double else { continue }
            let due = Date(timeIntervalSince1970: ms / 1000)
            guard let at = time(for: due) else { continue }
            let c = UNMutableNotificationContent()
            c.title = title
            let hour = due.formatted(date: .omitted, time: .shortened)
            c.body = Calendar.current.isDate(at, inSameDayAs: due) ? "Due today at \(hour)." : "Due tomorrow at \(hour)."
            c.sound = .default
            c.userInfo = ["id": id]
            let parts = Calendar.current.dateComponents([.year, .month, .day, .hour, .minute], from: at)
            try? await center.add(UNNotificationRequest(identifier: id, content: c, trigger: UNCalendarNotificationTrigger(dateMatching: parts, repeats: false)))
        }
    }
    /// 5 PM the day before, or 2 hours before if that has passed.
    private static func time(for due: Date) -> Date? {
        let cal = Calendar.current, now = Date.now
        if let before = cal.date(byAdding: .day, value: -1, to: due), let evening = cal.date(bySettingHour: 17, minute: 0, second: 0, of: before), evening > now { return evening }
        let late = due.addingTimeInterval(-2 * 3600)
        return late > now ? late : nil
    }
}
