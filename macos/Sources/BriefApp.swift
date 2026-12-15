import SwiftUI

/// Closing the window quits, and quitting signs out: the session is only in memory (see API.swift).
final class AppDelegate: NSObject, NSApplicationDelegate {
    func applicationWillFinishLaunching(_ notification: Notification) { API.forgetSavedSession() }
    func applicationShouldTerminateAfterLastWindowClosed(_ sender: NSApplication) -> Bool { true }
}

@main
struct BriefApp: App {
    @NSApplicationDelegateAdaptor(AppDelegate.self) private var appDelegate
    @StateObject private var store = Store()

    var body: some Scene {
        WindowGroup {
            Group {
                if store.launching {
                    if store.showSplash { SplashView() } else { LaunchingView() }
                } else if store.needsSignIn {
                    SignInView()
                } else if store.needsOnboarding {
                    OnboardingView()
                } else {
                    ContentView()
                }
            }
            .environmentObject(store)
            .task { await store.checkSession() }
            .animation(.easeInOut(duration: 0.35), value: store.launching)
        }
        .defaultSize(width: 1100, height: 750)
    }
}
