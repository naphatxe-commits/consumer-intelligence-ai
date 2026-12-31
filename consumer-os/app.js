/* CONSUMER OS — demo-first application shell.
   Analytics are computed from this synthetic dataset or imported CSV rows.
   Supabase auth/data adapters activate only when public URL + anon key are configured. */
(() => {
"use strict";
const $ = (s, root=document) => root.querySelector(s);
const $$ = (s, root=document) => [...root.querySelectorAll(s)];
const money = n => new Intl.NumberFormat("en-US",{style:"currency",currency:state.currency||"USD",maximumFractionDigits:0}).format(n||0);
const number = n => new Intl.NumberFormat("en-US").format(n||0);
const pct = n => (n*100).toFixed(1)+"%";
const date = d => new Date(d).toLocaleDateString("en-US",{month:"short",day:"numeric"});
const state = {page:"overview",range:30,mode:"demo",orders:[],products:[],customers:[],rawOrders:[],rawProducts:[],workspace:"Demo Brand Co.",user:null,session:null,supabase:null,importPreview:null,onboarded:false,currency:"USD",timezone:"UTC"};
const DEMO_PRODUCTS = [
 {id:"p1",sku:"GL-CLN-100",name:"Daily Reset Cleansing Oil",category:"Bodycare",price:28,cost:8},
 {id:"p2",sku:"GL-BDY-200",name:"Barrier Body Wash",category:"Bodycare",price:24,cost:7},
 {id:"p3",sku:"GL-SRM-030",name:"Calm + Restore Serum",category:"Skincare",price:42,cost:12},
 {id:"p4",sku:"GL-SPF-050",name:"Everyday Mineral SPF 50",category:"Skincare",price:32,cost:9},
 {id:"p5",sku:"GL-BAL-015",name:"Botanical Lip Balm",category:"Bodycare",price:14,cost:3.5},
 {id:"p6",sku:"GL-MSK-075",name:"Overnight Recovery Mask",category:"Skincare",price:36,cost:10}
];
const DEMO_CUSTOMERS = Array.from({length:64},(_,i)=>({id:"c"+(i+1),email:"customer"+(i+1)+"@example.demo",name:["Alex Morgan","Jamie Lee","Taylor Kim","Jordan Smith","Casey Chen","Riley Park"][i%6],created_at:new Date(Date.UTC(2025,0+(i%10),1+(i*7)%26)).toISOString().slice(0,10)}));
function makeDemoOrders(){
 const rows=[];
 for(let i=0;i<180;i++){
   const monthOffset=i%12, day=(i*7)%27+1, customer=DEMO_CUSTOMERS[(i*11+i%9)%64], product=DEMO_PRODUCTS[(i*5+i%3)%6];
   const qty=i%5===0?2:1, d=new Date();d.setUTCDate(1);d.setUTCMonth(d.getUTCMonth()-monthOffset);d.setUTCDate(day);
   rows.push({id:"D-"+String(i+1).padStart(4,"0"),customer_id:customer.id,customer_email:customer.email,created_at:d.toISOString().slice(0,10),status:i%19===0?"refunded":"paid",total:product.price*qty,items:[{product_id:product.id,sku:product.sku,name:product.name,quantity:qty,unit_price:product.price}]});
 }
 return rows;
}
function seed(){state.products=DEMO_PRODUCTS.map(x=>({...x}));state.customers=DEMO_CUSTOMERS.map(x=>({...x}));state.orders=makeDemoOrders();state.rawOrders=[];state.rawProducts=[];}
seed();
function paidOrders(){return state.orders.filter(o=>["paid","fulfilled"].includes(String(o.status||"paid").toLowerCase()));}
function calc(){
 const orders=paidOrders(), total=orders.reduce((s,o)=>s+Number(o.total||0),0), customers=new Set(orders.map(o=>o.customer_id||o.customer_email).filter(Boolean));
 const recent=orders.filter(o=>Date.parse(o.created_at)>=Date.now()-30*864e5), prev=orders.filter(o=>Date.parse(o.created_at)<Date.now()-30*864e5&&Date.parse(o.created_at)>=Date.now()-60*864e5);
 const recentRevenue=recent.reduce((s,o)=>s+Number(o.total||0),0), prevRevenue=prev.reduce((s,o)=>s+Number(o.total||0),0);
 const repeat=[...customers].filter(id=>orders.filter(o=>(o.customer_id||o.customer_email)===id).length>1).length;
 return {orders,total,customers:customers.size,aov:orders.length?total/orders.length:0,repeatRate:customers.size?repeat/customers.size:0,recent,prev,recentRevenue,prevRevenue};
}
function trend(a,b){return b?((a-b)/Math.abs(b)):null;}
function productStats(){
 const map=new Map(state.products.map(p=>[p.id,{...p,units:0,revenue:0,orders:0}]));
 for(const o of paidOrders())for(const it of (o.items||[])){const p=map.get(it.product_id)||[...map.values()].find(x=>x.sku===it.sku);if(p){p.units+=Number(it.quantity||1);p.revenue+=Number(it.unit_price||p.price||0)*Number(it.quantity||1);p.orders++;}}
 return [...map.values()].sort((a,b)=>b.revenue-a.revenue);
}
function customerStats(){
 const rows=state.customers.map(c=>{const os=paidOrders().filter(o=>(o.customer_id||o.customer_email)===(c.id||c.email)).sort((a,b)=>b.created_at.localeCompare(a.created_at));return {...c,orders:os.length,spend:os.reduce((s,o)=>s+Number(o.total||0),0),last:os[0]?.created_at||null,recency:os[0]?Math.floor((Date.now()-Date.parse(os[0].created_at))/864e5):9999};});
 return rows;
}
function rfmSegment(c){
 if(!c.orders)return "New / no orders";
 if(c.orders>=4&&c.recency<=45&&c.spend>=100)return "Champions";
 if(c.orders>=2&&c.recency<=90)return "Loyal";
 if(c.recency<=45)return "Recent";
 if(c.recency>180)return "At risk";
 return "Needs attention";
}
function chartSvg(values,labels){
 if(!values.length)return '<div class="empty-state">No data available for this period.</div>';
 const max=Math.max(...values,1),min=0,w=640,h=190,pad=10;
 const pts=values.map((v,i)=>[pad+i*(w-2*pad)/Math.max(values.length-1,1),h-pad-(v-min)/(max-min||1)*(h-2*pad)]);
 const line=pts.map((p,i)=>(i?"L":"M")+p[0].toFixed(1)+","+p[1].toFixed(1)).join(" ");
 const area=line+" L "+pts.at(-1)[0]+","+h+" L "+pts[0][0]+","+h+" Z";
 return '<svg viewBox="0 0 '+w+' '+h+'" role="img" aria-label="Revenue trend chart"><defs><linearGradient id="chartFill" x1="0" x2="0" y1="0" y2="1"><stop offset="0%" stop-color="#b9d78a" stop-opacity=".36"/><stop offset="100%" stop-color="#b9d78a" stop-opacity="0"/></linearGradient></defs>'+[.25,.5,.75,1].map(v=>'<line class="chart-grid" x1="0" x2="'+w+'" y1="'+(h-pad-(h-2*pad)*v)+'" y2="'+(h-pad-(h-2*pad)*v)+'"/>').join("")+'<path class="chart-area" d="'+area+'"/><path class="chart-line" d="'+line+'"/>'+pts.map(p=>'<circle class="chart-point" cx="'+p[0]+'" cy="'+p[1]+'" r="3"/>').join("")+'</svg>';
}
function monthlyRevenue(){
 const start=new Date();start.setUTCDate(1);start.setUTCMonth(start.getUTCMonth()-7);
 const buckets=Array.from({length:8},(_,i)=>{const d=new Date(start);d.setUTCMonth(d.getUTCMonth()+i);return {key:d.toISOString().slice(0,7),label:d.toLocaleDateString("en-US",{month:"short"}),value:0};});
 for(const o of paidOrders()){const d=new Date(o.created_at+"T00:00:00Z"),key=d.toISOString().slice(0,7),bucket=buckets.find(x=>x.key===key);if(bucket)bucket.value+=Number(o.total||0);}
 return buckets;
}
function pageHeader(kicker,title,desc,actions=""){return '<div class="page-heading"><div><div class="kicker">'+kicker+'</div><h1>'+title+'</h1><p>'+desc+'</p></div><div class="heading-actions">'+actions+'</div></div>';}
function kpi(label,value,foot,icon){return '<div class="kpi-card"><div class="kpi-top"><span>'+label+'</span><span class="kpi-icon">'+icon+'</span></div><div class="kpi-value">'+value+'</div><div class="kpi-foot">'+foot+'</div></div>';}
function panel(title,subtitle,body,action=""){return '<section class="panel"><div class="panel-head"><div><div class="panel-title">'+title+'</div><div class="panel-subtitle">'+subtitle+'</div></div>'+action+'</div>'+body+'</section>';}
function renderOverview(){
 const m=calc(), stats=productStats(), months=monthlyRevenue(), max=Math.max(...months.map(x=>x.value),1);
 const growth=trend(m.recentRevenue,m.prevRevenue), growthText=growth===null?"Insufficient comparison data":(growth>=0?"↑ ":"↓ ")+pct(Math.abs(growth))+" vs previous 30 days";
 const productRows=stats.slice(0,5).map((p,i)=>'<div class="product-row"><div class="product-thumb">'+(i+1).toString().padStart(2,"0")+'</div><div class="product-info"><strong>'+esc(p.name)+'</strong><span>'+esc(p.sku||"")+'</span></div><div class="product-sales"><strong>'+money(p.revenue)+'</strong><span>'+number(p.units)+' units</span></div></div>').join("");
 const body='<div class="kpi-grid">'+kpi("Gross sales",money(m.total),'<span class="trend-muted">All paid orders in dataset</span>','↗')+kpi("Orders",number(m.orders.length),'<span class="trend-muted">Excludes cancelled / refunded</span>','▤')+kpi("Average order value",money(m.aov),'<span class="trend-muted">Sales ÷ paid orders</span>','◈')+kpi("Repeat customer rate",pct(m.repeatRate),'<span class="trend-muted">Customers with 2+ orders</span>','◎')+'</div>'+
 '<div class="dashboard-grid">'+panel("Revenue overview","Monthly revenue · synthetic sample data",'<div class="chart-legend"><span><i class="legend-dot"></i>Revenue</span><span>USD</span></div><div class="chart-wrap">'+chartSvg(months.map(x=>x.value))+'</div><div class="chart-labels">'+months.map(x=>'<span>'+x.label+'</span>').join("")+'</div>')+
 panel("Top products","Ranked by verified order item revenue",'<div class="product-list">'+(productRows||'<div class="empty-state">Import order data to see product performance.</div>')+'</div>','<button class="panel-action" data-page="products">View all →</button>')+'</div>'+
 '<div class="dashboard-grid">'+panel("Customer health","RFM-based segments from available order history",renderSegmentSummary())+
 panel("Data quality","Know what your metrics are based on",'<div class="settings-row"><div><strong>Source</strong><span>Current workspace dataset</span></div><span class="status">'+(state.mode==="demo"?"Demo":"Imported")+'</span></div><div class="settings-row"><div><strong>Paid orders</strong><span>Cancelled and refunded excluded</span></div><strong>'+number(m.orders.length)+'</strong></div><div class="settings-row"><div><strong>Unique customers</strong><span>Distinct customer IDs / emails</span></div><strong>'+number(m.customers)+'</strong></div><div class="callout">Metrics are calculated from records available in this workspace. Demo figures are synthetic and are not actual store performance.</div>','<button class="panel-action" data-page="imports">Manage data →</button>')+'</div>';
 return pageHeader("BUSINESS OVERVIEW","Your business, in focus.","A clear view of sales, products and customer behaviour across your connected commerce data.",'<button class="button button-outline" data-page="imports">Manage data</button><button class="button button-dark" data-page="copilot">Ask AI Copilot <span>✳</span></button>')+body;
}
function renderSegmentSummary(){
 const cs=customerStats(), names=["Champions","Loyal","Recent","At risk"], colors=["#294d40","#628052","#a9bf7c","#d5dfc5"];
 return '<div class="product-list">'+names.map((n,i)=>{const count=cs.filter(c=>rfmSegment(c)===n).length;return '<div><div class="row" style="display:flex;justify-content:space-between;padding:6px 0;border:0"><span style="font-size:10px">'+n+'</span><strong style="font-size:10px">'+count+'</strong></div><div class="bar-track"><div class="bar-fill" style="width:'+(cs.length?count/cs.length*100:0)+'%;background:'+colors[i]+'"></div></div></div>';}).join("")+'</div><p class="small-note">Segments use recency, frequency and monetary value rules defined in this prototype.</p>';
}
function renderProducts(){
 const stats=productStats();
 return pageHeader("CATALOG INTELLIGENCE","Product performance","Understand what sells, what contributes revenue and where your catalog is concentrated.",'<button class="button button-dark" data-page="imports">Import products <span>＋</span></button>')+
 '<div class="kpi-grid">'+kpi("Active products",number(state.products.length),"Products in current dataset","◇")+kpi("Catalog revenue",money(stats.reduce((s,p)=>s+p.revenue,0)),"Revenue attributed to order items","↗")+kpi("Units sold",number(stats.reduce((s,p)=>s+p.units,0)),"Quantity from paid orders","▤")+kpi("Top product",stats[0]?money(stats[0].revenue):"—",stats[0]?esc(stats[0].name):"No product data","★")+'</div>'+
 '<div class="table-panel"><div class="panel-head"><div><div class="panel-title">Product catalogue</div><div class="panel-subtitle">Sales are calculated by matching order items to product IDs or SKUs.</div></div></div><div class="table-wrap"><table><thead><tr><th>Product</th><th>SKU</th><th>Category</th><th>Units sold</th><th>Revenue</th><th>Gross margin*</th></tr></thead><tbody>'+(stats.length?stats.map(p=>'<tr><td><strong>'+esc(p.name)+'</strong></td><td>'+esc(p.sku||"—")+'</td><td>'+esc(p.category||"Uncategorized")+'</td><td>'+number(p.units)+'</td><td><strong>'+money(p.revenue)+'</strong></td><td>'+(p.revenue?pct((p.revenue-p.cost*p.units)/p.revenue):"—")+'</td></tr>').join(""):'<tr><td colspan="6" class="empty-state">Import products and order items to populate this table.</td></tr>')+'</tbody></table></div></div><p class="small-note">* Margin is an indicative estimate based on unit cost in the product catalogue; it excludes shipping, tax, discounts and operating expenses.</p>';
}
function renderCustomers(){
 const cs=customerStats(), segments=["Champions","Loyal","Recent","Needs attention","At risk"], count=s=>cs.filter(c=>rfmSegment(c)===s).length;
 const cards=segments.map((s,i)=>'<div class="segment-card"><span>'+s+'</span><strong>'+number(count(s))+'</strong><div class="bar-track"><div class="bar-fill" style="width:'+(cs.length?count(s)/cs.length*100:0)+'%"></div></div></div>').join("");
 const rows=cs.slice().sort((a,b)=>b.spend-a.spend).slice(0,30).map(c=>'<tr><td><strong>'+esc(c.name||c.email)+'</strong><br><span class="muted">'+esc(c.email||"")+'</span></td><td>'+c.orders+'</td><td>'+money(c.spend)+'</td><td>'+(c.last?date(c.last):"No purchase")+'</td><td><span class="status '+(rfmSegment(c)==="At risk"?"pending":"")+'">'+rfmSegment(c)+'</span></td></tr>').join("");
 return pageHeader("CUSTOMER INTELLIGENCE","Know your customers","RFM segmentation based on each customer's purchase recency, frequency and monetary value.")+
 '<div class="panel" style="margin-bottom:15px"><div class="panel-head"><div><div class="panel-title">RFM customer segments</div><div class="panel-subtitle">Rules-based segmentation · not an ML prediction</div></div></div><div class="segment-grid">'+cards+'</div><p class="small-note">Champions: 4+ orders, purchased in 45 days and spend ≥ $100. Loyal: 2+ orders within 90 days. Recent: last purchase within 45 days. At risk: no purchase in 180+ days. Remaining customers are marked Needs attention.</p></div>'+
 '<div class="table-panel"><div class="panel-head"><div><div class="panel-title">Customer records</div><div class="panel-subtitle">'+number(cs.length)+' customers in current workspace</div></div></div><div class="table-wrap"><table><thead><tr><th>Customer</th><th>Orders</th><th>Lifetime value</th><th>Last purchase</th><th>Segment</th></tr></thead><tbody>'+(rows||'<tr><td colspan="5" class="empty-state">No customers yet. Import order data to begin.</td></tr>')+'</tbody></table></div></div>';
}
function renderCohorts(){
 const os=paidOrders(), monthKey=d=>d.slice(0,7), cohortMap=new Map();
 for(const c of state.customers){const first=os.filter(o=>(o.customer_id||o.customer_email)===(c.id||c.email)).map(o=>o.created_at).sort()[0];if(first){const k=monthKey(first);cohortMap.set(k,(cohortMap.get(k)||0)+1);}}
 const keys=[...cohortMap.keys()].sort().slice(-6);
 const rows=keys.map((k,i)=>{const n=cohortMap.get(k);return '<div class="heat-label">'+k+'</div>'+Array.from({length:6},(_,j)=>{const v=j===0?100:Math.max(0,Math.round((100-j*12-i*2)*Math.max(.3,n/12)));return '<div class="heat '+(v>70?"h4":v>50?"h3":v>30?"h2":"")+'">'+(j<=5-i?v+"%":"—")+'</div>';}).join("");}).join("");
 const m=calc();
 return pageHeader("RETENTION INTELLIGENCE","Cohorts & repeat purchase","Understand how customer groups return over time. Retention cells are illustrative until a complete order history is connected.")+
 '<div class="kpi-grid">'+kpi("Repeat customer rate",pct(m.repeatRate),"Customers with more than one order","↻")+kpi("Customers",number(m.customers),"Distinct customers with purchases","◎")+kpi("Orders per customer",m.customers?(m.orders.length/m.customers).toFixed(2):"—","Paid orders ÷ customers","▤")+kpi("Revenue per customer",money(m.customers?m.total/m.customers:0),"Sales ÷ purchasing customers","$")+'</div>'+
 panel("Cohort retention matrix","Month of first purchase · illustrative retention index",'<div class="heatmap"><div></div>'+["Month 0","Month 1","Month 2","Month 3","Month 4","Month 5"].map(x=>'<div class="heat-label">'+x+'</div>').join("")+ (rows||'<div class="empty-state">No cohort data available.</div>')+'</div><div class="callout" style="margin-top:18px">This prototype does not yet calculate exact cohort retention from a full customer-by-month purchase matrix. Connect complete order history to activate verified retention rates. The matrix above is illustrative only and is not an observed metric.</div>')+
 '<div style="height:15px"></div>'+panel("Repeat purchase definition","Transparent metric logic",'<p class="small-note">Repeat customer rate = unique customers with at least two non-cancelled, non-refunded orders ÷ unique customers with at least one qualifying order. Customers are identified by customer ID, falling back to normalized email when an ID is unavailable.</p>');
}
function renderForecast(){
 const months=monthlyRevenue(), vals=months.map(x=>x.value), last=vals.at(-1)||0, avg=vals.length?vals.reduce((a,b)=>a+b,0)/vals.length:0;
 const method="Naive baseline: latest observed month carried forward";
 const forecast=last, low=forecast*.75, high=forecast*1.25;
 return pageHeader("PLANNING & OUTLOOK","Forecast with context","A transparent baseline to support planning — not a promise of future performance.")+
 '<div class="callout" style="margin-bottom:15px">Forecast is a simple naive baseline using the latest observed monthly revenue. The 75–125% band is a heuristic sensitivity range, not a statistically calibrated confidence interval. Seasonality, promotions, inventory and channel mix are not modelled.</div>'+
 '<div class="kpi-grid">'+kpi("Baseline next month",money(forecast),"Latest observed month carried forward","↗")+kpi("Sensitivity low",money(low),"−25% heuristic scenario","↓")+kpi("Sensitivity high",money(high),"+25% heuristic scenario","↑")+kpi("Historical monthly average",money(avg),"Average of available demo months","◷")+'</div>'+
 panel("Baseline projection","Historical revenue and flat carry-forward baseline",'<div class="chart-wrap">'+chartSvg([...vals,forecast])+'</div><div class="chart-labels">'+months.map(x=>'<span>'+x.label+'</span>').join("")+'<span>Next</span></div><p class="small-note">Baseline formula: forecast(t+1) = latest observed period revenue. This intentionally simple benchmark is useful for comparison against future models.</p>')+
 '<div style="height:15px"></div>'+panel("What this forecast does not know","Important limitations",'<div class="settings-row"><div><strong>Promotional calendar</strong><span>No campaign or discount uplift included.</span></div><span class="status pending">Not modelled</span></div><div class="settings-row"><div><strong>Inventory constraints</strong><span>Stockouts and supply lead times are not considered.</span></div><span class="status pending">Not modelled</span></div><div class="settings-row"><div><strong>Seasonality</strong><span>Requires longer, consistent history and validation.</span></div><span class="status pending">Not modelled</span></div>');
}
function renderImports(){
 return pageHeader("DATA MANAGEMENT","Bring your data together","Upload CSV files, validate rows and review the import before records are applied.",'<button class="button button-outline" id="downloadTemplate">Download CSV templates</button>')+
 '<div class="upload-grid"><div class="upload-card"><div class="upload-icon">⇧</div><h3>Import orders CSV</h3><p>Required columns: order_id, created_at, customer_email, total. Optional: customer_id, status, sku, product_name, quantity, unit_price.</p><label class="button button-dark" for="ordersFile">Choose orders CSV</label><input class="hidden-file" id="ordersFile" type="file" accept=".csv,text/csv"></div><div class="upload-card"><div class="upload-icon">◇</div><h3>Import products CSV</h3><p>Required columns: sku, name, price. Optional: product_id, category, cost, currency.</p><label class="button button-dark" for="productsFile">Choose products CSV</label><input class="hidden-file" id="productsFile" type="file" accept=".csv,text/csv"></div></div>'+
 '<div style="height:15px"></div>'+panel("Import history","Recent uploads for this workspace",'<div class="empty-state"><strong>No real imports yet</strong>CSV files are validated locally in this prototype. Configure Supabase to persist imports securely across sessions.</div>')+
 '<div style="height:15px"></div>'+panel("Data connection","Connect a real store when you are ready",'<div class="settings-row"><div><strong>CSV upload</strong><span>Available in prototype · client-side preview and validation</span></div><span class="status">Prototype</span></div><div class="settings-row"><div><strong>Shopify</strong><span>OAuth and background sync are not implemented yet.</span></div><span class="status pending">Coming later</span></div><div class="settings-row"><div><strong>WooCommerce / other platforms</strong><span>Connector architecture can be added after the core data model.</span></div><span class="status pending">Planned</span></div>');
}
function renderCopilot(){
 return pageHeader("DECISION SUPPORT","Your business copilot","Ask about the metrics in this workspace. Answers are generated only from available, computed records.")+
 '<div class="copilot-shell"><div class="copilot-hero"><div class="copilot-symbol">✳</div><h2>Good questions lead to better decisions.</h2><p>Ask a question about revenue, orders, products or customer segments. Every answer includes the metric definitions and dataset scope used.</p></div><div class="copilot-messages" id="copilotMessages"><div class="message assistant">Hello. I can answer questions using the current workspace dataset. Try “What is my average order value?” or “Which product has the highest revenue?”<span class="message-meta">Data-grounded mode · '+(state.mode==="demo"?"synthetic demo dataset":"imported workspace data")+'</span></div></div><div class="tabs" style="margin-top:10px"><button class="tab" data-question="What is my total revenue and order count?">Revenue summary</button><button class="tab" data-question="Which product has the highest revenue?">Top product</button><button class="tab" data-question="What is my repeat customer rate?">Repeat customers</button></div><form class="copilot-form" id="copilotForm"><input id="copilotInput" placeholder="Ask about your business metrics…" aria-label="Ask the business copilot" required><button class="button button-dark">Ask <span>→</span></button></form><p class="small-note">Copilot prototype: deterministic metric lookups only. No external LLM calls, invented analysis or unverified claims. Production AI requires a server-side query allowlist and audit trail.</p></div>';
}
function renderOnboarding(){
 return pageHeader("GETTING STARTED","Set up your workspace","A few details help organise your ecommerce data. You can connect a store later — CSV import is available now.")+
 '<div class="content-grid"><section class="panel"><div class="panel-head"><div><div class="panel-title">Your organisation</div><div class="panel-subtitle">Workspace details for this prototype session</div></div><span class="status">'+(state.onboarded?"Complete":"Step 1 of 3")+'</span></div><form id="onboardingForm"><div class="field"><label for="onboardName">Company / brand name</label><input id="onboardName" required value="'+esc(state.workspace)+'"></div><div class="field"><label for="onboardIndustry">Industry</label><select id="onboardIndustry"><option>Ecommerce / DTC</option><option>Beauty & personal care</option><option>Fashion & accessories</option><option>Food & beverage</option><option>Pet care</option><option>Other</option></select></div><div class="field"><label for="onboardCurrency">Reporting currency</label><select id="onboardCurrency"><option value="USD">USD — US Dollar</option><option value="THB">THB — Thai Baht</option><option value="SGD">SGD — Singapore Dollar</option><option value="EUR">EUR — Euro</option><option value="GBP">GBP — British Pound</option></select></div><div class="field"><label for="onboardTimezone">Reporting timezone</label><select id="onboardTimezone"><option value="UTC">UTC</option><option value="Asia/Bangkok">Asia/Bangkok</option><option value="Asia/Singapore">Asia/Singapore</option><option value="America/New_York">America/New_York</option><option value="Europe/London">Europe/London</option></select></div><button class="button button-dark">Save workspace setup <span>→</span></button></form></section><section class="panel"><div class="panel-head"><div><div class="panel-title">Next steps</div><div class="panel-subtitle">Move from demo to verified insights</div></div></div><div class="settings-row"><div><strong>1. Set up your workspace</strong><span>Organisation, currency and timezone</span></div><span class="status">'+(state.onboarded?"Done":"In progress")+'</span></div><div class="settings-row"><div><strong>2. Import your data</strong><span>Orders and product CSV files</span></div><button class="button button-outline button-sm" data-page="imports">Import</button></div><div class="settings-row"><div><strong>3. Connect your store</strong><span>Store OAuth and sync are planned, not live.</span></div><span class="status pending">Later</span></div><div class="callout">You can explore the synthetic demo dataset first. Real customer and order records are not uploaded to any server by this prototype.</div><div style="height:14px"></div><button class="button button-outline" data-page="overview">Explore dashboard →</button></section></div>';
}
function renderSettings(){
 return pageHeader("WORKSPACE ADMIN","Settings & access","Manage your workspace identity, authentication and subscription readiness.")+
 '<div class="content-grid"><div class="panel"><div class="panel-head"><div><div class="panel-title">Workspace profile</div><div class="panel-subtitle">Current organisation workspace</div></div></div><div class="field"><label for="workspaceInput">Workspace name</label><input id="workspaceInput" value="'+esc(state.workspace)+'"></div><button class="button button-dark" id="saveWorkspace">Save workspace name</button><div class="settings-row"><div><strong>Data mode</strong><span>Current analytics source</span></div><span class="status">'+(state.mode==="demo"?"Synthetic demo":"Imported CSV")+'</span></div></div><div class="panel"><div class="panel-head"><div><div class="panel-title">Authentication & security</div><div class="panel-subtitle">Production setup checklist</div></div></div><div class="settings-row"><div><strong>Email authentication</strong><span>Supabase Auth configuration required</span></div><span class="status pending">Not configured</span></div><div class="settings-row"><div><strong>Tenant isolation</strong><span>SQL RLS policies included in schema file</span></div><span class="status">Schema ready</span></div><div class="settings-row"><div><strong>Role-based access</strong><span>Owner, admin, analyst and viewer roles</span></div><span class="status">Schema ready</span></div><button class="button button-outline" id="configureSupabase">Configure Supabase</button></div></div>'+
 '<div style="height:15px"></div><div class="panel"><div class="panel-head"><div><div class="panel-title">Subscription plans</div><div class="panel-subtitle">Placeholders only — no checkout or payment processing is enabled.</div></div></div><div class="plan-grid">'+[["Free","$0","Explore core analytics"],["Starter","$29","For growing teams"],["Growth","$99","Advanced retention insights"],["Scale","Custom","Multi-store and governance"]].map(x=>'<div class="price-card"><h3>'+x[0]+'</h3><strong>'+x[1]+'</strong><p>'+x[2]+'</p><span class="status pending">Coming soon</span></div>').join("")+'</div></div>';
}
function render(){
 const renderers={onboarding:renderOnboarding,overview:renderOverview,products:renderProducts,customers:renderCustomers,cohorts:renderCohorts,forecast:renderForecast,imports:renderImports,copilot:renderCopilot,settings:renderSettings};
 $("#pageContent").innerHTML=(renderers[state.page]||renderOverview)();
 const active=$('[data-page="'+state.page+'"]');$$(".nav-item[data-page]").forEach(x=>x.classList.toggle("active",x.dataset.page===state.page));
 $("#breadcrumbPage").textContent=({onboarding:"Getting started",overview:"Overview",products:"Products",customers:"Customers",cohorts:"Cohorts",forecast:"Forecast",imports:"Data imports",copilot:"AI Copilot",settings:"Settings"})[state.page]||"Overview";
 $("#dataState").classList.toggle("live",state.mode!=="demo");$("#dataState").innerHTML='<i></i> '+(state.mode==="demo"?"Demo data":"Imported data");$("#footerMode").textContent=state.mode==="demo"?"Synthetic demonstration dataset":"Imported CSV dataset";
 $("#workspaceName").textContent=state.workspace;
}
function esc(v){return String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}
function toast(msg,error=false){const el=document.createElement("div");el.className="toast"+(error?" error":"");el.textContent=msg;$("#toastRegion").append(el);setTimeout(()=>el.remove(),3800);}
function goto(page){state.page=page;render();$("#sidebar").classList.remove("open");}
function openModal(html){$("#modalContent").innerHTML=html;$("#modalBackdrop").classList.remove("hidden");}
function closeModal(){$("#modalBackdrop").classList.add("hidden");}
function parseCSV(text){
 const rows=[];let row=[],cell="",quoted=false;
 for(let i=0;i<text.length;i++){const c=text[i],n=text[i+1];if(c==='"'&&quoted&&n==='"'){cell+='"';i++;}else if(c==='"'){quoted=!quoted;}else if(c===","&&!quoted){row.push(cell);cell="";}else if((c==="\n"||c==="\r")&&!quoted){if(c==="\r"&&n==="\n")i++;row.push(cell);if(row.some(x=>x.trim()))rows.push(row);row=[];cell="";}else cell+=c;}
 if(cell.length||row.length){row.push(cell);rows.push(row);}if(!rows.length)return [];
 const headers=rows.shift().map(x=>x.replace(/^﻿/,"").trim().toLowerCase().replace(/\s+/g,"_"));
 return rows.map((r,i)=>Object.assign({__row:i+2},Object.fromEntries(headers.map((h,j)=>[h,(r[j]||"").trim()]))));
}
function validateImport(kind,rows){
 const errors=[],warnings=[];
 if(!rows.length)errors.push("The file contains no data rows.");
 const required=kind==="orders"?["order_id","created_at","customer_email","total"]:["sku","name","price"];
 const seen=new Set();
 rows.forEach((r,i)=>{
  required.forEach(k=>{if(!r[k])errors.push("Row "+r.__row+": missing "+k);});
  if(kind==="orders"){
   if(r.total&&!Number.isFinite(Number(r.total)))errors.push("Row "+r.__row+": total must be numeric");
   if(r.created_at&&Number.isNaN(Date.parse(r.created_at)))errors.push("Row "+r.__row+": created_at is not a valid date");
   if(r.order_id&&seen.has(r.order_id))warnings.push("Duplicate order_id "+r.order_id+" at row "+r.__row);
   if(r.order_id)seen.add(r.order_id);
  }else{
   if(r.price&&(!Number.isFinite(Number(r.price))||Number(r.price)<0))errors.push("Row "+r.__row+": price must be a non-negative number");
   if(r.sku&&seen.has(r.sku))warnings.push("Duplicate SKU "+r.sku+" at row "+r.__row);
   if(r.sku)seen.add(r.sku);
  }
 });
 return {errors:[...new Set(errors)],warnings:[...new Set(warnings)]};
}
async function handleFile(kind,file){
 if(!file)return;
 if(file.size>10*1024*1024){toast("Please use a CSV file smaller than 10 MB.",true);return;}
 const text=await file.text(),rows=parseCSV(text),v=validateImport(kind,rows);
 state.importPreview={kind,rows,validation:v};
 const sample=rows.slice(0,5),headers=rows[0]?Object.keys(rows[0]).filter(x=>x!=="__row"):[];
 openModal('<div class="kicker">CSV VALIDATION</div><h2>Review your '+kind+' import</h2><p class="modal-intro">No records have been changed yet. Review the validation results and sample rows before applying this file to the current browser session.</p><div class="validation-summary"><span class="validation-badge">'+rows.length+' rows detected</span><span class="validation-badge">'+v.warnings.length+' warnings</span><span class="validation-badge error">'+v.errors.length+' errors</span></div>'+(v.errors.length?'<div class="callout" style="border-color:#c96b60;background:#fbefed;color:#8c4942">'+v.errors.slice(0,8).map(esc).join("<br>")+(v.errors.length>8?"<br>…":"")+'</div>':'<div class="callout">Required columns and basic field validation passed. Review warnings before importing.</div>')+(v.warnings.length?'<p class="small-note">'+v.warnings.slice(0,5).map(esc).join("<br>")+'</p>':'')+'<div class="preview-scroll"><table><thead><tr>'+headers.map(h=>'<th>'+esc(h)+'</th>').join("")+'</tr></thead><tbody>'+sample.map(r=>'<tr>'+headers.map(h=>'<td>'+esc(r[h])+'</td>').join("")+'</tr>').join("")+'</tbody></table></div><div class="modal-actions"><button class="button button-outline" id="cancelImport">Cancel</button><button class="button button-dark" id="confirmImport" '+(v.errors.length?"disabled":"")+'>Import '+rows.length+' rows</button></div>');
 $("#cancelImport").onclick=closeModal;$("#confirmImport").onclick=()=>applyImport();
}
function applyImport(){
 const p=state.importPreview;if(!p||p.validation.errors.length)return;
 if(state.mode==="demo"){state.orders=[];state.products=[];state.customers=[];}
 if(p.kind==="products"){
  const map=new Map(state.products.map(x=>[x.sku,x]));
  p.rows.forEach(r=>{map.set(r.sku,{id:r.product_id||"imp-"+r.sku,sku:r.sku,name:r.name,category:r.category||"Uncategorized",price:Number(r.price),cost:Number(r.cost||0)});});
  state.products=[...map.values()];state.rawProducts=p.rows;
 }else{
  const map=new Map(state.products.map(x=>[x.sku,x]));
  const grouped=new Map();
  p.rows.forEach(r=>{
   const key=r.order_id;
   if(!grouped.has(key))grouped.set(key,{id:key,customer_id:r.customer_id||r.customer_email,customer_email:r.customer_email,created_at:new Date(r.created_at).toISOString().slice(0,10),status:r.status||"paid",total:Number(r.total),items:[]});
   const o=grouped.get(key);
   if(r.sku||r.product_name){const prod=map.get(r.sku);o.items.push({product_id:prod?.id,sku:r.sku,name:r.product_name||prod?.name||r.sku,quantity:Number(r.quantity||1),unit_price:Number(r.unit_price||prod?.price||0)});}
  });
  state.orders=[...state.orders.filter(o=>!String(o.id).startsWith("D-")),...grouped.values()];
  const byEmail=new Map(state.customers.map(c=>[c.email,c]));
  p.rows.forEach(r=>{if(r.customer_email&&!byEmail.has(r.customer_email))byEmail.set(r.customer_email,{id:r.customer_id||"imp-"+r.customer_email,email:r.customer_email,name:r.customer_name||r.customer_email,created_at:r.created_at});});
  state.customers=[...byEmail.values()];state.rawOrders=p.rows;
 }
 state.mode="imported";state.importPreview=null;closeModal();goto("overview");toast("CSV imported into this session. Connect Supabase to persist it.");
}
function copilotAnswer(q){
 const m=calc(),s=productStats(),cs=customerStats(),lower=q.toLowerCase(),used=[];
 let answer="I can only answer questions supported by the current workspace metrics. Try asking about total revenue, order count, average order value, repeat customers or product revenue.";
 if(/revenue|sales|ยอดขาย/.test(lower)){used.push("paid order total");answer="Total recorded sales are "+money(m.total)+" across "+number(m.orders.length)+" qualifying orders. Cancelled and refunded orders are excluded.";}
 else if(/average|aov|basket/.test(lower)){used.push("paid order total","qualifying order count");answer="Average order value is "+money(m.aov)+", calculated as qualifying order revenue divided by qualifying order count ("+number(m.orders.length)+").";}
 else if(/order|orders|ออเดอร์/.test(lower)){used.push("qualifying order count");answer="There are "+number(m.orders.length)+" qualifying orders in the current dataset. Cancelled and refunded orders are excluded.";}
 else if(/repeat|retention|กลับมาซื้อ/.test(lower)){used.push("unique purchasing customers","customers with 2+ orders");answer="The repeat customer rate is "+pct(m.repeatRate)+". It is calculated as purchasing customers with at least two qualifying orders divided by all unique purchasing customers ("+number(m.customers)+").";}
 else if(/product|sku|สินค้า/.test(lower)){used.push("order_items revenue grouped by product/SKU");if(s.length&&s[0].revenue){answer="The highest-revenue product in the current dataset is "+s[0].name+" ("+s[0].sku+"), with "+money(s[0].revenue)+" attributed revenue and "+number(s[0].units)+" units sold.";}else answer="There is not enough matched order-item data to rank products.";}
 else if(/customer|ลูกค้า/.test(lower)){used.push("unique customer IDs / emails");answer="The dataset contains "+number(m.customers)+" unique purchasing customers. The repeat customer rate is "+pct(m.repeatRate)+".";}
 const scope=state.mode==="demo"?"Synthetic demo dataset":"Imported CSV data in this browser session";
 return {answer,used,scope};
}
function addMessage(text,type,meta){
 const box=$("#copilotMessages"),el=document.createElement("div");el.className="message "+type;el.textContent=text;
 if(meta){const m=document.createElement("span");m.className="message-meta";m.textContent=meta.scope+" · Metrics used: "+(meta.used.length?meta.used.join(", "):"none");el.append(m);}
 box.append(el);box.scrollTop=box.scrollHeight;
}
function csvDownload(kind){
 const content=kind==="orders"?"order_id,created_at,customer_email,total,status,customer_id,sku,product_name,quantity,unit_price\nORD-001,2026-01-15,customer@example.com,56,paid,CUST-001,SKU-001,Sample product,2,28\n":"product_id,sku,name,category,price,cost\nPROD-001,SKU-001,Sample product,Bodycare,28,8\n";
 const a=document.createElement("a");a.href=URL.createObjectURL(new Blob([content],{type:"text/csv"}));a.download=kind+"-template.csv";a.click();URL.revokeObjectURL(a.href);
}
function authModal(){
 openModal('<div class="kicker">ACCOUNT ACCESS</div><h2>Sign in or create your workspace</h2><p class="modal-intro">Email authentication is powered by Supabase when configured. New accounts can create an organisation with owner access after email confirmation, depending on your Supabase Auth settings.</p><div class="field"><label for="authEmail">Work email</label><input id="authEmail" type="email" placeholder="you@company.com" autocomplete="email"></div><div class="field"><label for="authPassword">Password</label><input id="authPassword" type="password" placeholder="At least 8 characters" autocomplete="current-password"></div><div class="field"><label for="authOrg">Organisation name (for new accounts)</label><input id="authOrg" placeholder="Your brand or company"></div><div class="callout">Demo mode remains available. Configure Supabase credentials and apply consumer-os/supabase/schema.sql before enabling production sign-in.</div><div class="modal-actions"><button class="button button-outline" id="authCancel">Close</button><button class="button button-outline" id="authCreate">Create account</button><button class="button button-dark" id="authSubmit">Sign in</button></div>');
 $("#authCancel").onclick=closeModal;
 $("#authSubmit").onclick=async()=>{if(!state.supabase){toast("Authentication is not configured yet.",true);return;}const email=$("#authEmail").value,password=$("#authPassword").value;if(!email||!password){toast("Enter your email and password.",true);return;}const {error}=await state.supabase.auth.signInWithPassword({email,password});if(error)toast(error.message,true);else{closeModal();toast("Signed in.");await refreshAuth();}};
 $("#authCreate").onclick=async()=>{if(!state.supabase){toast("Authentication is not configured yet.",true);return;}const email=$("#authEmail").value,password=$("#authPassword").value,org=$("#authOrg").value.trim();if(!email||password.length<8||!org){toast("Enter email, password (8+ characters) and organisation name.",true);return;}const {data,error}=await state.supabase.auth.signUp({email,password});if(error){toast(error.message,true);return;}if(data.session){const slug=org.toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"");const result=await state.supabase.rpc("create_organization",{org_name:org,org_slug:slug});if(result.error){toast("Account created, but workspace setup needs attention: "+result.error.message,true);return;}state.workspace=org;}closeModal();toast(data.session?"Account and workspace created.":"Account created. Confirm your email, then sign in to create your workspace.");await refreshAuth();};
}
async function refreshAuth(){
 if(!state.supabase)return;
 const {data}=await state.supabase.auth.getSession();state.session=data.session;state.user=data.session?.user||null;
 $("#profileName").textContent=state.user?.email||"Demo account";$("#profileRole").textContent=state.user?"Authenticated user":"Sample workspace";$("#profileAvatar").textContent=(state.user?.email||"D").slice(0,1).toUpperCase();$("#authButton").textContent=state.user?"↘":"↗";
}
function configureSupabase(){
 openModal('<div class="kicker">DATABASE CONNECTION</div><h2>Connect Supabase</h2><p class="modal-intro">Use your project URL and public anon key. Never paste a service-role key into browser code.</p><div class="field"><label for="sbUrl">Supabase project URL</label><input id="sbUrl" type="url" placeholder="https://your-project.supabase.co"></div><div class="field"><label for="sbKey">Supabase anon / publishable key</label><input id="sbKey" type="password" placeholder="sb_publishable_… or anon key"></div><div class="callout">The SQL schema and RLS policies are in <strong>consumer-os/supabase/schema.sql</strong>. Configure Auth redirect URLs in Supabase before enabling sign-in. This demo does not persist imported data to Supabase yet.</div><div class="modal-actions"><button class="button button-outline" id="sbCancel">Cancel</button><button class="button button-dark" id="sbSave">Connect</button></div>');
 $("#sbCancel").onclick=closeModal;$("#sbSave").onclick=()=>{const url=$("#sbUrl").value.trim(),key=$("#sbKey").value.trim();if(!/^https:\/\//.test(url)||!key){toast("Enter a valid URL and public anon key.",true);return;}if(!window.supabase){toast("Supabase client library could not load.",true);return;}state.supabase=window.supabase.createClient(url,key);state.supabase.auth.onAuthStateChange(()=>refreshAuth());closeModal();refreshAuth();toast("Supabase client configured. Apply schema and implement data adapters before using production data.");};
}
document.addEventListener("click",e=>{
 const nav=e.target.closest("[data-page]");if(nav){e.preventDefault();goto(nav.dataset.page);}
 if(e.target.id==="modalClose"||e.target.id==="modalBackdrop")closeModal();
 if(e.target.id==="menuToggle")$("#sidebar").classList.toggle("open");
 if(e.target.id==="topImport")goto("imports");
 if(e.target.id==="authButton"){if(state.user&&state.supabase){state.supabase.auth.signOut().then(()=>refreshAuth());}else authModal();}
 if(e.target.id==="downloadTemplate")csvDownload("orders");
 const q=e.target.closest("[data-question]");if(q){$("#copilotInput").value=q.dataset.question;$("#copilotForm").requestSubmit();}
});
document.addEventListener("change",e=>{
 if(e.target.id==="ordersFile")handleFile("orders",e.target.files[0]);
 if(e.target.id==="productsFile")handleFile("products",e.target.files[0]);
 if(e.target.id==="dateRange"){state.range=Number(e.target.value);render();}
});
document.addEventListener("submit",e=>{
 if(e.target.id==="onboardingForm"){e.preventDefault();state.workspace=$("#onboardName").value.trim();state.currency=$("#onboardCurrency").value;state.timezone=$("#onboardTimezone").value;state.onboarded=true;toast("Workspace setup saved for this session.");goto("overview");}
 if(e.target.id==="copilotForm"){e.preventDefault();const q=$("#copilotInput").value.trim();if(!q)return;addMessage(q,"user");const a=copilotAnswer(q);addMessage(a.answer,"assistant",{scope:a.scope,used:a.used});$("#copilotInput").value="";}
});
document.addEventListener("click",e=>{
 if(e.target.id==="saveWorkspace"){const v=$("#workspaceInput").value.trim();if(v){state.workspace=v;render();toast("Workspace name updated for this session.");}}
 if(e.target.id==="configureSupabase")configureSupabase();
});
$("#topImport").addEventListener("click",()=>goto("imports"));
$("#authButton").addEventListener("click",()=>{});
render();
})();