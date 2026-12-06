// Footer yang selalu menempel di bawah layar. Halaman yang memakainya WAJIB memberi ruang kosong
// di bawah konten (mis. class "pb-20" pada <main>) supaya konten terakhir tidak tertutup footer.
export default function StickyFooter({ children }) {
  return <footer className="fixed inset-x-0 bottom-0 z-40 border-t border-slate-200 bg-white print:hidden">
    <div className="flex w-full flex-wrap items-center justify-between gap-x-5 gap-y-1 px-4 py-2.5 text-xs text-slate-600 sm:px-6 lg:px-8">{children}</div>
  </footer>
}
