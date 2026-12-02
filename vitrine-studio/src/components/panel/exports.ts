import { storeUrl, type Store } from '@/services/panelApi';
function loadImage(url: string): Promise<HTMLImageElement> { return new Promise((resolve, reject) => { const img = new Image(); img.onload = () => resolve(img); img.onerror = reject; img.src = url; }); }
export async function renderMockup(store: Store): Promise<HTMLCanvasElement> {
  const canvas = document.createElement('canvas'); canvas.width = 1600; canvas.height = 1080;
  const ctx = canvas.getContext('2d'); if (!ctx) throw new Error('Canvas indisponível');
  const colors = getComputedStyle(document.documentElement);
  const token = (name: string) => colors.getPropertyValue(name).trim();
  const accent = token(`--store-${store.color}`) || token('--store-emerald');
  const paper = token('--studio-paper'), ink = token('--studio-ink'), device = token('--foreground'), dark = token('--background');
  ctx.fillStyle = token('--secondary'); ctx.fillRect(0,0,1600,1080);
  ctx.fillStyle = token('--muted-foreground'); ctx.font = '18px Inter, sans-serif'; ctx.fillText('VITRINE STUDIO  /  SEU NEGÓCIO, EM TODAS AS TELAS',80,90);
  const products = store.products.filter(p => p.selected);
  const images = await Promise.all(products.slice(0,6).map(p => loadImage(p.image)));
  const logo = store.logo ? await loadImage(store.logo).catch(() => null) : null;
  function screen(x: number,y: number,w: number,h: number,mobile=false) {
    if (!ctx) return;
    ctx.save(); ctx.beginPath(); ctx.rect(x,y,w,h); ctx.clip(); ctx.fillStyle=paper;ctx.fillRect(x,y,w,h);
    const center = x+w/2;
    ctx.fillStyle=accent;ctx.fillRect(x,y,w, mobile?5:7);
    if (logo) ctx.drawImage(logo,center-18,y+20,36,36);
    ctx.textAlign='center';ctx.fillStyle=ink;ctx.font=`${mobile?20:28}px Georgia, serif`;ctx.fillText(store.name,center,y+(logo?85:55),w-25);
    ctx.font=`${mobile?9:12}px Inter, sans-serif`;ctx.fillText('@'+store.handle,center,y+(logo?105:78),w-20);
    const bannerY=y+(logo?126:95);
    ctx.fillStyle=accent;ctx.globalAlpha=.15;ctx.fillRect(x+16,bannerY,w-32,mobile?95:130);ctx.globalAlpha=1;
    ctx.font=`${mobile?22:40}px Georgia, serif`;ctx.fillStyle=ink;ctx.fillText(['Sua essência. Seu brilho.','Detalhes que encantam.','Feito para você.'][store.banner%3] ?? 'Sua essência. Seu brilho.',center,bannerY+(mobile?43:62),w-50);
    ctx.font=`${mobile?9:13}px Inter, sans-serif`;ctx.fillText('Peças escolhidas para os seus melhores momentos',center,bannerY+(mobile?69:93),w-45);
    const columns=mobile?2:3, gap=mobile?12:20, cardW=(w-32-(columns-1)*gap)/columns, startY=bannerY+(mobile?115:153);
    products.slice(0,mobile?4:6).forEach((p,i) => { const img=images[i];if(!img)return;const px=x+16+(i%columns)*(cardW+gap),py=startY+Math.floor(i/columns)*(cardW+42);ctx.drawImage(img,px,py,cardW,cardW);ctx.textAlign='left';ctx.fillStyle=ink;ctx.font=`${mobile?8:11}px Inter,sans-serif`;ctx.fillText(p.name,px,py+cardW+17,cardW);ctx.font=`600 ${mobile?9:12}px Inter,sans-serif`;ctx.fillText(p.soldOut?'ESGOTADO':`R$ ${p.price}`,px,py+cardW+34,cardW); });
    ctx.restore();ctx.textAlign='left';
  }
  // Laptop and smartphone, actual store content rendered inside both screens.
  ctx.fillStyle=dark;ctx.beginPath();ctx.roundRect(85,218,1090,680,22);ctx.fill();screen(105,239,1050,637);
  ctx.fillStyle=device;ctx.beginPath();ctx.roundRect(30,898,1190,25,[0,0,20,20]);ctx.fill();ctx.fillStyle=token('--border');ctx.fillRect(500,898,260,8);
  ctx.fillStyle=dark;ctx.beginPath();ctx.roundRect(1200,290,295,635,40);ctx.fill();screen(1215,307,265,599,true);
  ctx.fillStyle=dark;ctx.beginPath();ctx.roundRect(1287,309,122,19,10);ctx.fill();
  ctx.fillStyle=token('--muted-foreground');ctx.font='18px Inter,sans-serif';ctx.textAlign='center';ctx.fillText(storeUrl(store),800,1013);ctx.textAlign='left';
  return canvas;
}
export function downloadBlob(blob: Blob, filename: string) { const url=URL.createObjectURL(blob);const a=document.createElement('a');a.href=url;a.download=filename;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000); }
export async function exportCatalog(store: Store) {
  const { jsPDF } = await import('jspdf'); const pdf=new jsPDF(); const products=store.products.filter(p=>p.selected);
  for(let start=0;start<products.length;start+=6) {
    if(start>0)pdf.addPage();pdf.setFontSize(23);pdf.text(store.name,15,22);pdf.setFontSize(10);pdf.text(`Catálogo | @${store.handle}`,15,32);pdf.text(storeUrl(store),15,40);
    const batch=products.slice(start,start+6);
    for(let i=0;i<batch.length;i++){const p=batch[i];if(!p)continue;const img=await loadImage(p.image);const c=document.createElement('canvas');c.width=500;c.height=500;const context=c.getContext('2d');if(!context)continue;context.drawImage(img,0,0,500,500);const x=15+(i%2)*95,y=50+Math.floor(i/2)*75;pdf.addImage(c.toDataURL('image/jpeg'),'JPEG',x,y,60,53);pdf.setFontSize(10);pdf.text(pdf.splitTextToSize(p.name,85),x,y+59);pdf.setFontSize(11);pdf.text(p.soldOut?'ESGOTADO':`R$ ${p.price}`,x,y+70);}
    pdf.setFontSize(9);pdf.text(`WhatsApp: ${store.whatsapp} | ${store.city}`,15,285);
  }
  pdf.save(`${store.slug}-catalogo.pdf`);
}
