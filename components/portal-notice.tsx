export function PlayStoreIcon() {
  return <svg aria-hidden="true" viewBox="0 0 24 26" className="h-5 w-5">
          <path fill="#4285f4" d="M2 1.5Q1 2 1 3v20q0 1 .9 1.5L13.5 13Z"/>
          <path fill="#34a853" d="M2 1.5Q3 .7 4.5 1.6L18 9.4 13.5 13Z"/>
          <path fill="#fbbc04" d="M13.5 13 18 9.4l4 2.3q1.6 1.3 0 2.6L18 16.6Z"/>
          <path fill="#ea4335" d="M1.9 24.5q1.1.8 2.6-.1L18 16.6 13.5 13Z"/>
        </svg>
}

export function PortalNotice() {
  return <div className="login-portal-error rounded-xl border border-amber-400/30 bg-amber-400/10 p-3 text-sm text-amber-100">
    <label className="flex items-center gap-2 font-semibold">
      <input type="checkbox" checked disabled readOnly className="accent-amber-400" />
      Skip Student Portal login
    </label>
    <p className="mt-1 text-xs leading-relaxed">Student Portal is temporarily disabled on the web while we update sign-in.</p>
    <div className="mt-3 flex flex-wrap items-center gap-3 border-t border-amber-500/25 pt-3">
      <p className="min-w-[125px] flex-1 text-xs leading-relaxed">Use our Android app for full access to Student Portal features.</p>
      <a href="https://play.google.com/store/apps/details?id=in.edutechsrm.app"
        target="_blank" rel="noopener noreferrer"
        aria-label="Get EdutechSRM on the Google Play Store"
        className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-white/25 bg-black px-3 text-sm font-bold text-white transition hover:border-white focus-visible:outline-2 focus-visible:outline-offset-2">
        <PlayStoreIcon/>
        Play Store
      </a>
    </div>
  </div>
}
