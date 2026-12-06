// Semua data konfigurasi/harga ada di sini (dummy). Nanti diganti respons API.
export const OUTLETS = {
  'KSR-8492': { id:'OUT-01', code:'Outlet 01', name:'Berkah Laundry', branch:'Cabang Utama', address:'Jl. Mawar No. 12, Jakarta', phone:'0812-3456-7890', logo:null },
  'KSR-1001': { id:'OUT-02', code:'Outlet 02', name:'Cahaya Laundry', branch:'Cabang Timur', address:'Jl. Melati No. 5, Bandung', phone:'0813-1111-2222', logo:null },
}
// Dipakai saat halaman dilihat TANPA login (mode pratinjau). Bukan outlet sungguhan.
export const GUEST_OUTLET = { id:'GUEST', code:'-', name:'KasirCuci', branch:'Pratinjau', address:'Masuk untuk menampilkan alamat outlet', phone:'-', logo:null }
// DEMO ONLY – bukan autentikasi produksi.
export const DEMO_CASHIERS = [
  { code:'KSR-8492', name:'Rina Sari' },
  { code:'KSR-1001', name:'Dimas Putra' },
]
// Kurir contoh (nomor palsu). Nanti dari backend (data kurir per outlet).
export const COURIERS = [
  { id:'c1', name:'Budi Prasetyo', phone:'6281200000001' },
  { id:'c2', name:'Dimas Santoso', phone:'6281200000002' },
  { id:'c3', name:'Rahmat Hidayat', phone:'6281200000003' },
]
export const KILOAN = [
  { id:'k1', name:'Cuci Komplit', desc:'Cuci + Kering + Setrika', price:8000, unit:'kg' },
  { id:'k2', name:'Kering Lipat', desc:'Tanpa Setrika', price:6000, unit:'kg' },
  { id:'k3', name:'Setrika Saja', desc:'Setrika Uap Presisi', price:5000, unit:'kg' },
]
export const SATUAN = [
  { cat:'Pakaian Luar', unit:'pcs', items:[{id:'s1',name:'Jas / Blazer',price:35000},{id:'s2',name:'Jaket',price:20000},{id:'s3',name:'Kemeja Setrika',price:15000}] },
  { cat:'Perlengkapan Tidur', unit:'pcs', items:[{id:'s4',name:'Bedcover Besar',price:50000},{id:'s5',name:'Selimut',price:20000}] },
  { cat:'Perlengkapan Rumah', unit:'m²', items:[{id:'s6',name:'Gorden / Tirai',price:12000},{id:'s7',name:'Karpet',price:30000}] },
]
export const SPEEDS = [
  { id:'reg', name:'Reguler (Standard - 3 Hari)', fee:0, hours:72 },
  { id:'kilat', name:'Kilat (24 Jam)', fee:15000, hours:24 },
  { id:'exp', name:'Express (12 Jam)', fee:25000, hours:12 },
  { id:'sexp', name:'Super Express (6 Jam)', fee:40000, hours:6 },
]
export const PERFUMES = ['Ocean Fresh','Lavender Pure','Akasia Soft','Tanpa Parfum / Non-Aroma']
// type: 'pct' (persen) | 'flat' (nominal). minTotal = min. subtotal layanan. maxDisc = batas potongan (opsional).
export const DISCOUNTS = [
  { id:'none',   name:'Tanpa Diskon',        desc:'Harga normal tanpa potongan promo',      type:'flat', value:0 },
  { id:'member', name:'Promo Member Setia',  desc:'Khusus pelanggan terdaftar • Tanpa min. order', type:'pct', value:10 },
  { id:'hemat5', name:'Cuci Hemat 5 Kg',     desc:'Min. transaksi Rp 35.000',               type:'flat', value:5000, minTotal:35000 },
  { id:'jumat',  name:'Promo Jumat Berkah',  desc:'Min. transaksi Rp 50.000 (Maks. Rp 15.000)', type:'pct', value:15, minTotal:50000, maxDisc:15000 },
]
export const DELIVERY_FEE = 10000
export const STATUSES = { masuk:'Antrean Masuk', proses:'Proses', siap:'Siap Ambil / Antar', selesai:'Selesai', batal:'Dibatalkan' }
// Hak akses transisi status per peran (konfigurasi, bisa dari backend).
export const PERMISSIONS = { kasir:{ transitions:{ masuk:['proses'], proses:['siap'], siap:['selesai'] }, cancel:['masuk','proses'] } }

const h = n => new Date(Date.now()+n*36e5).toISOString()
const mk = (i,name,phone,item,qty,price,unit,st,pay,method,deliv,hrs,ago,speed='reg',extra={}) => {
  const sub=Math.round(qty*price), d=new Date(Date.now()-ago*36e5), n=String(i).padStart(3,'0')
  const ymd=d.toISOString().slice(0,10).replace(/-/g,'')
  return { id:'seed'+i, invoice:`INV-${ymd}-${n}`, createdAt:d.toISOString(), cashier:'Rina Sari', outlet:OUTLETS['KSR-8492'],
    customer:{name,phone}, delivery:deliv, address:deliv==='kurir'?'Jl. Contoh No. 1':'', speed:SPEEDS.find(s=>s.id===speed), perfume:'Ocean Fresh', note:'',
    items:[{key:item,name:item,qty,price,unit,type:unit==='kg'?'Kiloan':'Satuan'}],
    totals:{subtotal:sub,extra:0,ship:0,disc:0,total:sub}, payment:{status:pay,method,paid:pay==='lunas'?sub:0,change:0}, status:st, eta:h(hrs), ...extra }
}
export const SEED = [
  mk(1,'Budi Santoso','812-3456-7890','Cuci Komplit',2.5,8000,'kg','proses','lunas','tunai','outlet',5,2),
  mk(2,'Siti Aminah','813-9876-5432','Cuci Komplit',4,8000,'kg','masuk','belum','nanti','kurir',3,1,'kilat',
    { address:'Perum Candi Indah Blok C-12, Ngaglik, Sleman', location:{ lat:-7.7456, lng:110.3814 } }),
  mk(3,'Andi Wijaya','811-2233-4455','Setrika Saja',3,5000,'kg','proses','lunas','qris','outlet',20,5),
  mk(4,'Dewi Lestari','856-7788-9900','Bedcover Besar',2,50000,'pcs','selesai','lunas','tunai','kurir',-20,48,'reg',
    { address:'Kost Putri Melati, Jl. Kaliurang KM 5.2 No. 41', dispatch:{ courierId:'c1', status:'diantar', sentAt:h(-22), deliveredAt:h(-20) } }),
  mk(5,'Rizky Pratama','878-1122-3344','Cuci Komplit',5,8000,'kg','siap','belum','nanti','outlet',-1,30),
  mk(6,'Pak Joko','812-3456-7891','Cuci Komplit',5,8000,'kg','siap','belum','nanti','kurir',2,6,'reg',
    { address:'Jl. Affandi No. 12, Gejayan, Sleman', location:{ lat:-7.7715, lng:110.3870 } }),
  mk(7,'Anisa Rahma','812-9988-7766','Kering Lipat',4,6000,'kg','siap','lunas','tunai','kurir',3,8,'reg',
    { address:'Jl. Kaliurang KM 6, Gg. Pandega Sakti No. 8', location:{ lat:-7.7560, lng:110.3790 }, dispatch:{ courierId:'c1', status:'belum' } }),
]
