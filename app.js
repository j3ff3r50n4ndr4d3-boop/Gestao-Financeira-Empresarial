
const {url:SUPABASE_URL, publishableKey:SUPABASE_PUBLISHABLE_KEY}=window.FINCRO_CONFIG||{};
if(!SUPABASE_URL||!SUPABASE_PUBLISHABLE_KEY) throw new Error('Configure o Supabase em config.js antes de iniciar o Fincro Pro.');
const sb=window.supabase.createClient(SUPABASE_URL,SUPABASE_PUBLISHABLE_KEY,{auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:true}});
let user=null,companies=[],companyId=null,companyRoles={},branches=[],banks=[],categories=[],costs=[],contacts=[],txs=[],budgets=[],statementLines=[],recurring=[],ledgerAccounts=[],journalEntries=[],journalLines=[],employees=[],payrollRuns=[],payrollItems=[],products=[],stockMovements=[],warehouses=[],selectedWarehouseId=null,taxObligations=[],fiscalSettings=[],fiscalDocuments=[],logisticsShipments=[],logisticsReturns=[],logisticsOrders=[],logisticsLabelSettings=null,serviceCatalog=[],serviceContracts=[],serviceOrders=[],serviceCtes=[],serviceNotes=[],serviceCharges=[],ofxParsed=[];
const $=id=>document.getElementById(id), money=n=>new Intl.NumberFormat('pt-BR',{style:'currency',currency:'BRL'}).format(Number(n)||0), today=()=>{const d=new Date();return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`}, month=()=>today().slice(0,7), esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function msg(t){$('loginMsg').textContent=t}function showApp(){ $('login').classList.add('hidden');$('app').classList.remove('hidden');$('mobilebar').classList.remove('hidden');$('userEmail').textContent=user.email||'';updateAgentAccess() }
async function init(){try{const {data:{session},error}=await sb.auth.getSession();if(error)throw error;if(session){user=session.user;await loadCompanies()}sb.auth.onAuthStateChange(async(_e,s)=>{if(s&&!user){user=s.user;await loadCompanies()}else if(!s){user=null;$('app').classList.add('hidden');$('mobilebar').classList.add('hidden');$('login').classList.remove('hidden')}})}catch(e){msg('Falha ao conectar ao Supabase: '+e.message)}}
$('loginForm').addEventListener('submit',async e=>{e.preventDefault();msg('Autenticando...');const {data,error}=await sb.auth.signInWithPassword({email:$('email').value,password:$('password').value});if(error){msg(error.message);return}user=data.user;await loadCompanies()});
async function logout(){await sb.auth.signOut();location.reload()}
async function loadCompanies(){let {data,error}=await sb.from('companies').select('*').order('created_at');if(error){alert(error.message);return}companies=data||[];const memberships=await sb.from('company_members').select('company_id,role').eq('user_id',user.id);if(memberships.error){alert('Não foi possível verificar suas permissões: '+memberships.error.message);return}companyRoles=Object.fromEntries((memberships.data||[]).map(m=>[m.company_id,m.role]));showApp();$('companySelect').innerHTML=companies.map(c=>`<option value="${c.id}">${esc(c.trade_name||c.legal_name)}</option>`).join('');if(!companies.length){await addCompany(true);return}companyId=companies[0].id;$('companySelect').value=companyId;updateAgentAccess();await refreshAll()}
$('companySelect').addEventListener('change',async e=>{companyId=e.target.value;updateAgentAccess();await refreshAll()});
async function q(table,select='*',order=null){let req=sb.from(table).select(select).eq('company_id',companyId);if(order)req=req.order(order,{ascending:false});let {data,error}=await req;if(error)throw error;return data||[]}
async function refreshAll(){if(!companyId)return;try{[branches,banks,categories,costs,contacts,txs,budgets,statementLines,recurring,ledgerAccounts,journalEntries,journalLines,employees,payrollRuns,payrollItems,products,stockMovements,warehouses,taxObligations,fiscalSettings,fiscalDocuments]=await Promise.all([q('branches'),q('bank_accounts'),q('financial_categories'),q('cost_centers'),q('contacts'),q('financial_transactions','*','due_date'),q('budgets','*','period_month'),q('bank_statement_lines','*','posted_at'),q('recurring_rules'),q('chart_of_accounts'),q('journal_entries','*','entry_date'),q('journal_lines'),q('employees','*','full_name'),q('payroll_runs','*','competence'),q('payroll_items'),q('inventory_products','*','name'),q('inventory_movements','*','movement_date'),q('inventory_warehouses','*','name'),q('tax_obligations','*','due_date'),q('fiscal_settings'),q('fiscal_documents','*','created_at'),q('logistics_shipments','*','created_at'),q('logistics_returns','*','created_at'),q('logistics_checkout_orders','*','created_at'),q('service_catalog','*','name'),q('service_contracts','*','created_at'),q('service_orders','*','created_at'),q('service_cte_records','*','created_at'),q('service_notes','*','created_at'),q('service_charges','*','created_at')]);const {data:labelData,error:labelError}=await sb.from('logistics_label_settings').select('*').eq('company_id',companyId).maybeSingle();if(labelError)throw labelError;logisticsLabelSettings=labelData;renderAll()}catch(e){alert('Erro ao carregar dados: '+e.message)}}
function go(p){document.querySelectorAll('.page').forEach(x=>x.classList.toggle('active',x.id===p));document.querySelectorAll('.nav[data-page]').forEach(x=>x.classList.toggle('active',x.dataset.page===p));const t={dashboard:['Visão geral','Indicadores financeiros consolidados.'],transactions:['Contas a pagar e receber','Gerencie compromissos e liquidações.'],cashflow:['Fluxo de caixa','Movimentações realizadas e projeções.'],workingcapital:['Capital de giro e liquidez','NCG, indicadores de liquidez, obrigações e projeções.'],dre:['DRE gerencial','Resultado financeiro do período.'],accounting:['Contabilidade','Plano de contas, partidas dobradas e balanço gerencial.'],banks:['Contas bancárias','Saldos e contas da empresa.'],ofx:['Importação OFX','Conciliação de extratos bancários.'],reconcile:['Conciliação bancária','Associe linhas do extrato aos lançamentos financeiros.'],recurring:['Lançamentos recorrentes','Programe despesas e receitas periódicas.'],branches:['Empresas e filiais','Estrutura empresarial e unidades.'],contacts:['Clientes e fornecedores','Cadastro de parceiros comerciais.'],categories:['Categorias e custos','Plano financeiro e centros de custo.'],budgets:['Orçamentos','Planejamento versus realizado.'],employees:['Funcionários','Cadastro e situação da equipe.'],payroll:['Folha de pagamento','Competências, descontos e encargos.'],inventory:['Estoque','Produtos, materiais e movimentações.'],taxes:['Obrigações tributárias','Controle de vencimentos e pagamentos.'],fiscal:['Emissor de notas fiscais','NF-e, NFC-e, NFS-e, certificado A1 e homologação.'],logistics:['Logística','Postagens, logística reversa, checkout e etiquetas.'],services:['Serviços','Contratos, ordens de serviço, CT-e, notas, cobranças e relatórios.'],reports:['Relatórios','Exportação e análise dos dados.'],agents:['Central de Agentes IA','Assistentes internos para você e os gestores.'],settings:['Backup e segurança','Faça cópias, restaure ou limpe os dados da empresa ativa.']};$('pageTitle').textContent=t[p][0];$('pageSub').textContent=t[p][1];renderAll();if(p==='fiscal')loadFiscalCertificateStatus();if(p==='agents')loadAgentConversations()}
document.querySelectorAll('.nav[data-page]').forEach(n=>n.addEventListener('click',()=>go(n.dataset.page)));
function periodTx(){let p=$('period').value;return txs.filter(t=>{const d=t.status==='paid'?(t.paid_at||t.due_date):t.due_date;return p==='all'||(p==='year'?d.startsWith(today().slice(0,4)):d.startsWith(month()))})}$('period').addEventListener('change',renderAll);
function renderAll(){syncDemoControls();for(const id of ['reportStart','cfStart','dreStart'])if($(id)&&!$(id).value)$(id).value=month()+'-01';for(const id of ['reportEnd','cfEnd','dreEnd'])if($(id)&&!$(id).value)$(id).value=today();renderReports();renderDashboard();renderWorkingCapital();renderTransactions();renderCashflow();renderDRE();renderBanks();renderCompanies();renderContacts();renderCategories();renderBudgets();renderReconciliation();renderRecurring();renderAccounting();renderEmployees();renderPayroll();renderInventory();renderTaxes();renderFiscal();renderLogistics();renderServices();fillOFXAccounts()}
function totals(arr){let paid=arr.filter(t=>t.status==='paid'),inc=paid.filter(t=>t.direction==='income').reduce((s,t)=>s+Number(t.amount),0),out=paid.filter(t=>t.direction==='expense').reduce((s,t)=>s+Number(t.amount),0);return {inc,out,net:inc-out}}
function renderWorkingCapital(){
 const activeBanks=banks.filter(b=>b.is_active!==false);
 const cash=activeBanks.reduce((s,b)=>s+accountBalance(b),0);
 const openTx=txs.filter(t=>['open','overdue'].includes(String(t.status||'').toLowerCase()));
 const ar=openTx.filter(t=>t.direction==='income').reduce((s,t)=>s+Number(t.amount||0),0);
 const apItems=openTx.filter(t=>t.direction==='expense');
 const ap=apItems.reduce((s,t)=>s+Number(t.amount||0),0);
 const inventoryValue=products.filter(p=>p.is_active!==false).reduce((sum,p)=>{
  const balance=stockMovements.filter(m=>m.product_id===p.id).reduce((n,m)=>n+(m.movement_type==='out'?-1:1)*Number(m.quantity||0),0);
  return sum+balance*Number(p.cost_price||0);
 },0);
 const stockBelow=products.filter(p=>p.is_active!==false).filter(p=>{
  const balance=stockMovements.filter(m=>m.product_id===p.id).reduce((n,m)=>n+(m.movement_type==='out'?-1:1)*Number(m.quantity||0),0);
  return balance<Number(p.min_stock||0);
 }).length;
 const ncg=ar+inventoryValue-ap;
 const todayISO=today();
 const unpaidTaxes=taxObligations.filter(t=>['open','overdue'].includes(String(t.status||'').toLowerCase()));
 const taxOverdue=unpaidTaxes.filter(t=>t.due_date&&t.due_date<todayISO).reduce((s,t)=>s+Number(t.amount||0),0);
 const taxOpen=unpaidTaxes.filter(t=>!t.due_date||t.due_date>=todayISO).reduce((s,t)=>s+Number(t.amount||0),0);
 const draftPayroll=payrollRuns.filter(r=>String(r.status||'').toLowerCase()==='draft');
 const payrollPotential=draftPayroll.reduce((s,r)=>s+Number(r.gross_total||0)+Number(r.employer_charges_total||0),0);
 const taxDedup=unpaidTaxes.filter(t=>!apItems.some(x=>Number(x.amount)===Number(t.amount)&&x.due_date===t.due_date)).reduce((s,t)=>s+Number(t.amount||0),0);
 const knownLiabilities=ap+taxDedup;
 const currentAssets=cash+ar+inventoryValue;
 const cgl=currentAssets-knownLiabilities;
 const ratio=(n,d)=>d>0?(n/d).toFixed(2).replace('.',',')+'x':'Não calculável (sem passivo conhecido)';
 const set=(id,value)=>{const el=$(id);if(el)el.textContent=value};
 set('wcNcg',money(ncg));set('wcCgl',money(cgl));set('wcCash',money(cash));set('wcInventory',money(inventoryValue));
 set('wcStockCount',products.filter(p=>p.is_active!==false).length+' produtos ativos · '+stockBelow+' abaixo do mínimo');
 set('wcReceivables',money(ar));set('wcInventoryLine',money(inventoryValue));set('wcPayables',money(ap));set('wcNcgLine',money(ncg));
 set('wcTaxOverdue',money(taxOverdue));set('wcTaxOpen',money(taxOpen));set('wcPayrollDraft',money(payrollPotential)+' · '+draftPayroll.length+' folha(s) · fora da projeção');
 set('wcCurrent',ratio(currentAssets,knownLiabilities));set('wcQuick',ratio(cash+ar,knownLiabilities));set('wcImmediate',ratio(cash,knownLiabilities));
 set('wcLiquidityNote','Ativos conhecidos = caixa estimado + recebíveis + estoque. Passivos conhecidos = contas a pagar + tributos em aberto não identificados por mesmo valor e vencimento. Folha em rascunho é exibida à parte. A conciliação pode alterar os índices.');
 const forecast=[30,60,90].map(days=>{
  const limit=new Date(todayISO+'T12:00:00');limit.setDate(limit.getDate()+days);const horizon=limit.toISOString().slice(0,10);
  const txDue=openTx.filter(t=>t.due_date&&t.due_date<=horizon);
  const taxDue=unpaidTaxes.filter(t=>t.due_date&&t.due_date<=horizon&&!apItems.some(x=>Number(x.amount)===Number(t.amount)&&x.due_date===t.due_date));
  const receive=txDue.filter(t=>t.direction==='income').reduce((s,t)=>s+Number(t.amount||0),0);
  const pay=txDue.filter(t=>t.direction==='expense').reduce((s,t)=>s+Number(t.amount||0),0)+taxDue.reduce((s,t)=>s+Number(t.amount||0),0);
  return {days,receive,pay,balance:cash+receive-pay};
 });
 $('wcForecastRows').innerHTML=forecast.map(x=>'<tr><td>'+x.days+' dias</td><td class="positive">'+money(x.receive)+'</td><td class="negative">'+money(x.pay)+'</td><td><b>'+money(x.balance)+'</b></td></tr>').join('');
 const alerts=[];
 if(taxOverdue>0)alerts.push('<div class="statrow"><span class="negative">Tributos vencidos cadastrados</span><b>'+money(taxOverdue)+'</b></div>');
 if(taxOpen>0)alerts.push('<div class="statrow"><span>Tributos em aberto</span><b>'+money(taxOpen)+'</b></div>');
 if(payrollPotential>0)alerts.push('<div class="statrow"><span>Folha em rascunho: revisar e aprovar</span><b>'+money(payrollPotential)+'</b></div>');
 if(stockBelow>0)alerts.push('<div class="statrow"><span>Produtos abaixo do estoque mínimo</span><b>'+stockBelow+'</b></div>');
 if(ap===0)alerts.push('<div class="muted" style="padding:8px 0">Não há contas a pagar em aberto na amostra carregada. Confirme se todas as obrigações foram cadastradas.</div>');
 $('wcAlerts').innerHTML=alerts.join('')||'<div class="positive">Nenhum alerta identificado nos dados carregados.</div>';
}
function renderDashboard(){let a=periodTx(),v=totals(a),bal=banks.reduce((sum,b)=>sum+accountBalance(b),0);$('kBalance').textContent=money(bal);$('kIncome').textContent=money(v.inc);$('kExpense').textContent=money(v.out);$('kNet').textContent=money(v.net);$('kMargin').textContent='Margem líquida '+(v.inc?(v.net/v.inc*100).toFixed(1):0)+'%';let due=txs.filter(t=>t.status!=='paid'&&t.status!=='cancelled').sort((a,b)=>a.due_date.localeCompare(b.due_date)).slice(0,7);$('dueRows').innerHTML=due.map(t=>`<tr><td>${esc(t.description)}</td><td>${t.direction==='income'?'Receber':'Pagar'}</td><td>${fmt(t.due_date)}</td><td>${esc(contactName(t.contact_id))}</td><td class="${t.direction==='income'?'positive':'negative'}">${money(t.amount)}</td></tr>`).join('')||'<tr><td colspan="5" class="empty">Nenhum vencimento em aberto.</td></tr>';let vals=[];for(let i=5;i>=0;i--){let d=new Date();d.setDate(1);d.setMonth(d.getMonth()-i);let m=d.toISOString().slice(0,7),v=totals(txs.filter(t=>(t.status==='paid'?(t.paid_at||t.due_date):t.due_date).startsWith(m))); vals.push({m,...v})}let max=Math.max(1,...vals.flatMap(x=>[x.inc,x.out]));$('bars').innerHTML=vals.map(x=>`<div class="barcol"><div class="pair"><div class="bar in" style="height:${Math.max(3,x.inc/max*100)}%"></div><div class="bar" style="height:${Math.max(3,x.out/max*100)}%"></div></div><span class="month">${new Date(x.m+'-02').toLocaleDateString('pt-BR',{month:'short'})}</span></div>`).join('');let out=periodTx().filter(t=>t.direction==='expense'&&t.status==='paid').reduce((s,t)=>s+Number(t.amount),0),map={};periodTx().filter(t=>t.direction==='expense'&&t.status==='paid').forEach(t=>{let c=categories.find(c=>c.id===t.category_id)?.name||'Sem categoria';map[c]=(map[c]||0)+Number(t.amount)});$('spending').innerHTML=Object.entries(map).sort((a,b)=>b[1]-a[1]).slice(0,6).map(([n,v])=>`<div class="spend"><span>${esc(n)}</span><div class="progress"><i style="width:${out?v/out*100:0}%"></i></div><b>${out?(v/out*100).toFixed(0):0}%</b></div>`).join('')||'<div class="empty">Sem despesas liquidadas.</div>'}
function fmt(d){return d?new Date(d+'T12:00:00').toLocaleDateString('pt-BR'):'—'}function catName(id){return categories.find(x=>x.id===id)?.name||'—'}function contactName(id){return contacts.find(x=>x.id===id)?.name||'—'}
function renderTransactions(){let q=($('txSearch')?.value||'').toLowerCase(),dir=$('txDir')?.value||'',st=$('txStatus')?.value||'',arr=txs.filter(t=>(!q||String(t.description||'').toLowerCase().includes(q))&&(!dir||t.direction===dir)&&(!st||t.status===st));$('txRows').innerHTML=arr.map(t=>`<tr><td>${esc(t.description)}</td><td>${t.direction==='income'?'Receita':'Despesa'}</td><td>${esc(catName(t.category_id))}</td><td>${fmt(t.due_date)}</td><td><span class="tag">${statusLabel(t.status)}</span></td><td>${money(t.amount)}</td><td><button class="btn" onclick="editTx('${t.id}')">Editar</button> ${t.status==='open'||t.status==='overdue'?`<button class="btn" onclick="settleTx('${t.id}')">Liquidar</button>`:''} ${t.status!=='paid'?`<button class="btn" onclick="deleteTx('${t.id}')">Excluir</button>`:''}</td></tr>`).join('')||'<tr><td colspan="7" class="empty">Nenhum lançamento.</td></tr>'}

function editTx(id){
 const t=txs.find(x=>x.id===id&&x.company_id===companyId);
 if(!t){alert('Lançamento não encontrado na empresa ativa. Atualize a tela e tente novamente.');return}
 const html=field('description','Descrição','text',true,null,true)
  +field('direction','Tipo','select',true,[{value:'expense',label:'Despesa / a pagar'},{value:'income',label:'Receita / a receber'}])
  +field('amount','Valor (R$)','number')
  +field('due_date','Vencimento','date')
  +field('status','Status','select',true,[{value:'open',label:'Em aberto'},{value:'paid',label:'Pago / Recebido'},{value:'overdue',label:'Atrasado'},{value:'cancelled',label:'Cancelado'}])
  +field('paid_at','Data de pagamento / recebimento','date',false)
  +field('category_id','Categoria','select',false,opt(categories.map(c=>({...c,name:c.name}))))
  +field('branch_id','Filial','select',false,opt(branches))
  +field('bank_account_id','Conta bancária','select',false,opt(banks,'Sem conta vinculada'))
  +field('contact_id','Cliente / fornecedor','select',false,opt(contacts))
  +field('payment_method','Método de pagamento','select',false,[{value:'',label:'Não informado'},...paymentMethodOptions])
  +field('notes','Observações','text',false,null,true);
 modal('Editar lançamento',html,async f=>{
  const amount=Number(f.get('amount'));
  if(!Number.isFinite(amount)||amount<=0)throw new Error('Informe um valor maior que zero.');
  const status=f.get('status'),paidAt=status==='paid'?(f.get('paid_at')||t.paid_at||today()):null;
  if(status==='paid'&&!paidAt)throw new Error('Informe a data de pagamento/recebimento.');
  if(t.status==='paid'&&(amount!==Number(t.amount)||f.get('direction')!==t.direction)&&!confirm('Este lançamento já está liquidado. Alterar valor ou tipo pode afetar seus relatórios. Deseja continuar?'))throw new Error('Edição cancelada.');
  const changes={
   description:f.get('description').trim(),direction:f.get('direction'),amount,
   due_date:f.get('due_date'),status,paid_at:paidAt,
   category_id:f.get('category_id')||null,branch_id:f.get('branch_id')||null,
   bank_account_id:f.get('bank_account_id')||null,contact_id:f.get('contact_id')||null,
   payment_method:f.get('payment_method')||null,notes:f.get('notes')||null
  };
  if(!changes.description)throw new Error('Informe a descrição.');
  if(!changes.due_date)throw new Error('Informe o vencimento.');
  const {data,error}=await sb.from('financial_transactions').update(changes).eq('id',id).eq('company_id',companyId).select('id').maybeSingle();
  if(error)throw error;
  if(!data)throw new Error('Nenhum registro foi atualizado. Verifique suas permissões de edição (RLS) ou atualize a tela.');
 });
 const form=$('modalForm');
 for(const [name,value] of Object.entries({
  description:t.description??'',direction:t.direction??'expense',amount:t.amount??'',
  due_date:t.due_date??'',status:t.status??'open',paid_at:t.paid_at??'',
  category_id:t.category_id??'',branch_id:t.branch_id??'',
  bank_account_id:t.bank_account_id??'',contact_id:t.contact_id??'',payment_method:t.payment_method??'',notes:t.notes??''
 })){
  const input=form.elements.namedItem(name);if(input)input.value=value;
 }
}

function statusLabel(s){return {open:'Em aberto',paid:'Pago/Recebido',overdue:'Atrasado',cancelled:'Cancelado'}[s]||s}
async function settleTx(id){const t=txs.find(x=>x.id===id);if(!t||!['open','overdue'].includes(t.status))return;const {error}=await sb.from('financial_transactions').update({status:'paid',paid_at:today()}).eq('id',id).eq('company_id',companyId);if(error)alert(error.message);else await refreshAll()}
async function deleteTx(id){if(!confirm('Excluir este lançamento?'))return;let {error}=await sb.from('financial_transactions').delete().eq('id',id).eq('company_id',companyId);if(error)alert(error.message);else await refreshAll()}
function renderCashflow(){const {start,end}=cashflowRange();if(start>end){$('dailyRows').innerHTML='<tr><td colspan="4" class="empty">A data inicial não pode ser posterior à data final.</td></tr>';return}const a=txs.filter(t=>{const d=t.status==='paid'?(t.paid_at||t.due_date):t.due_date;return d>=start&&d<=end&&t.status!=='cancelled'});const paid=a.filter(t=>t.status==='paid'),inc=paid.filter(t=>t.direction==='income').reduce((s,t)=>s+Number(t.amount),0),out=paid.filter(t=>t.direction==='expense').reduce((s,t)=>s+Number(t.amount),0),pending=a.filter(t=>['open','overdue'].includes(t.status)).reduce((s,t)=>s+(t.direction==='income'?1:-1)*Number(t.amount),0);$('cfIn').textContent=money(inc);$('cfOut').textContent=money(out);$('cfNet').textContent=money(inc-out);$('cfFuture').textContent=money(pending);let grouping=$('cfGrouping')?.value||'day',map={};paid.forEach(t=>{let date=t.paid_at||t.due_date,key=grouping==='year'?date.slice(0,4):grouping==='month'?date.slice(0,7):date;map[key]??={i:0,o:0};map[key][t.direction==='income'?'i':'o']+=Number(t.amount)});$('dailyRows').innerHTML=Object.entries(map).sort((a,b)=>a[0].localeCompare(b[0])).map(([d,x])=>`<tr><td>${grouping==='day'?fmt(d):grouping==='month'?new Date(d+'-02T12:00:00').toLocaleDateString('pt-BR',{month:'long',year:'numeric'}):d}</td><td class="positive">${money(x.i)}</td><td class="negative">${money(x.o)}</td><td>${money(x.i-x.o)}</td></tr>`).join('')||'<tr><td colspan="4" class="empty">Sem movimentações realizadas.</td></tr>';renderDFC(a)}
function cashflowRange(){const start=$('cfStart')?.value||'0001-01-01',end=$('cfEnd')?.value||'9999-12-31';return {start,end}}
function reportRange(){const start=$('reportStart')?.value||'0001-01-01',end=$('reportEnd')?.value||'9999-12-31';return {start,end}}
function renderDFC(source=periodTx()){const paid=source.filter(t=>t.status==='paid'),groups=[['operating','Atividades operacionais'],['investing','Atividades de investimento'],['financing','Atividades de financiamento']];let sums={};groups.forEach(([k])=>sums[k]={inc:0,out:0});paid.forEach(t=>{const cat=categories.find(c=>c.id===t.category_id);let g=cat?.cashflow_group||'operating';if(!sums[g])g='operating';sums[g][t.direction==='income'?'inc':'out']+=Number(t.amount)});const net=k=>sums[k].inc-sums[k].out;groups.forEach(([k])=>{const el=$('dfc'+k[0].toUpperCase()+k.slice(1));if(el)el.textContent=money(net(k))});const total=groups.reduce((v,[k])=>v+net(k),0);if($('dfcNet'))$('dfcNet').textContent=money(total);if($('dfcRows'))$('dfcRows').innerHTML=groups.map(([k,n])=>`<tr><td>${n}</td><td class="positive">${money(sums[k].inc)}</td><td class="negative">${money(sums[k].out)}</td><td>${money(net(k))}</td></tr>`).join('')+`<tr><td><b>Variação líquida</b></td><td>${money(groups.reduce((v,[k])=>v+sums[k].inc,0))}</td><td>${money(groups.reduce((v,[k])=>v+sums[k].out,0))}</td><td><b>${money(total)}</b></td></tr>`}
async function updateDREGroup(id,value){const allowed=['Receita operacional','Receita financeira','Outras receitas','Custos diretos','Despesas com pessoal','Despesas administrativas','Despesas operacionais','Despesas financeiras','Investimentos','Financiamento'];if(!allowed.includes(value))return;const {error}=await sb.from('financial_categories').update({dre_group:value}).eq('id',id).eq('company_id',companyId);if(error){alert('Não foi possível atualizar o grupo DRE: '+error.message);return}const c=categories.find(x=>x.id===id);if(c)c.dre_group=value;renderCategories();renderDRE()}
async function updateCashflowGroup(id,value){if(!['operating','investing','financing'].includes(value))return;const {error}=await sb.from('financial_categories').update({cashflow_group:value}).eq('id',id).eq('company_id',companyId);if(error){alert('Não foi possível atualizar a classificação: '+error.message);return}const c=categories.find(x=>x.id===id);if(c)c.cashflow_group=value;renderCashflow()}
function reportTransactions(){const {start,end}=reportRange();return txs.filter(t=>t.status==='paid'&&(t.paid_at||t.due_date)>=start&&(t.paid_at||t.due_date)<=end).sort((a,b)=>(a.paid_at||a.due_date).localeCompare(b.paid_at||b.due_date))}
function renderReports(){if(!$('reportRows'))return;const arr=reportTransactions(),inc=arr.filter(t=>t.direction==='income').reduce((s,t)=>s+Number(t.amount),0),out=arr.filter(t=>t.direction==='expense').reduce((s,t)=>s+Number(t.amount),0);$('reportIncome').textContent=money(inc);$('reportExpense').textContent=money(out);$('reportNet').textContent=money(inc-out);$('reportCount').textContent=String(arr.length);$('reportRows').innerHTML=arr.map(t=>`<tr><td>${fmt(t.paid_at||t.due_date)}</td><td>${esc(t.description)}</td><td>${t.direction==='income'?'Entrada':'Saída'}</td><td>${esc(catName(t.category_id))}</td><td>${money(t.amount)}</td></tr>`).join('')||'<tr><td colspan="5" class="empty">Nenhuma movimentação liquidada no período.</td></tr>'}
function downloadCSV(rows,name){const csv='\ufeff'+rows.map(r=>r.map(v=>'"'+String(v??'').replaceAll('"','""')+'"').join(';')).join('\n'),a=document.createElement('a'),u=URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8'}));a.href=u;a.download=name;a.click();URL.revokeObjectURL(u)}
function exportReportCSV(){const arr=reportTransactions(),rows=[['Data de liquidação','Descrição','Tipo','Categoria','Valor (R$)'],...arr.map(t=>[t.paid_at||t.due_date,t.description,t.direction==='income'?'Entrada':'Saída',catName(t.category_id),Number(t.amount).toFixed(2).replace('.',',')])];downloadCSV(rows,'fincro-relatorio-financeiro.csv')}
function exportReportXLSX(){if(!window.XLSX){alert('A biblioteca de Excel não carregou. Use Exportar CSV ou tente novamente com conexão à internet.');return}const arr=reportTransactions(),rows=[['Data de liquidação','Descrição','Tipo','Categoria','Valor (R$)'],...arr.map(t=>[t.paid_at||t.due_date,t.description,t.direction==='income'?'Entrada':'Saída',catName(t.category_id),Number(t.amount)])];const ws=XLSX.utils.aoa_to_sheet(rows);ws['!cols']=[{wch:18},{wch:38},{wch:14},{wch:26},{wch:18}];const wb=XLSX.utils.book_new();XLSX.utils.book_append_sheet(wb,ws,'Movimentações');XLSX.writeFile(wb,'fincro-relatorio-financeiro.xlsx')}
function printReport(){const arr=reportTransactions(),{start,end}=reportRange(),inc=arr.filter(t=>t.direction==='income').reduce((s,t)=>s+Number(t.amount),0),out=arr.filter(t=>t.direction==='expense').reduce((s,t)=>s+Number(t.amount),0),rows=arr.map(t=>`<tr><td>${fmt(t.paid_at||t.due_date)}</td><td>${esc(t.description)}</td><td>${t.direction==='income'?'Entrada':'Saída'}</td><td>${esc(catName(t.category_id))}</td><td>${money(t.amount)}</td></tr>`).join('');const w=window.open('','_blank');if(!w){alert('Permita pop-ups para gerar o relatório em PDF.');return}w.document.write(`<!doctype html><html lang="pt-BR"><meta charset="utf-8"><title>Relatório Fincro Pro</title><style>body{font:14px Arial;margin:32px;color:#172033}h1{font-size:22px}p{color:#526078}table{width:100%;border-collapse:collapse;margin-top:22px}th,td{padding:9px;border-bottom:1px solid #ddd;text-align:left}th{background:#f1f4f8}.totais{display:flex;gap:30px;margin:20px 0;font-weight:bold}@media print{button{display:none}}</style><h1>FINCRO PRO — Relatório financeiro</h1><p>Período: ${fmt(start)} a ${fmt(end)}</p><div class="totais"><span>Entradas: ${money(inc)}</span><span>Saídas: ${money(out)}</span><span>Resultado: ${money(inc-out)}</span></div><table><thead><tr><th>Data</th><th>Descrição</th><th>Tipo</th><th>Categoria</th><th>Valor</th></tr></thead><tbody>${rows||'<tr><td colspan="5">Sem movimentações no período.</td></tr>'}</tbody></table><p>Relatório gerencial baseado em títulos liquidados.</p><script>window.onload=()=>window.print()<\\/script></html>`);w.document.close()}
function dreRange(){return {start:$('dreStart')?.value||'0001-01-01',end:$('dreEnd')?.value||'9999-12-31'}}
function classifyDRE(t){const c=categories.find(x=>x.id===t.category_id),raw=String(c?.dre_group||'').trim(),g=raw.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/\s+/g,' '),amount=Number(t.amount)||0;if(!raw)return {kind:'unclassified',label:'Sem classificação DRE',amount,direction:t.direction};const map={ 'receita operacional':'operatingRevenue','receita financeira':'financialRevenue','outras receitas':'otherRevenue','custos diretos':'directCost','despesas com pessoal':'operatingExpense','despesas administrativas':'operatingExpense','despesas operacionais':'operatingExpense','despesas financeiras':'financialExpense','investimentos':'investment','financiamento':'financing','impostos':'operatingExpense' };const kind=map[g];if(!kind)return {kind:'unclassified',label:raw+' (grupo não reconhecido)',amount,direction:t.direction};const incomeKinds=['operatingRevenue','financialRevenue','otherRevenue'];const expenseKinds=['directCost','operatingExpense','financialExpense'];if(incomeKinds.includes(kind)&&t.direction!=='income'||expenseKinds.includes(kind)&&t.direction!=='expense'||kind==='investment'&&t.direction!=='expense'&&t.direction!=='income'||kind==='financing'&&t.direction!=='expense'&&t.direction!=='income')return {kind:'unclassified',label:raw+' (natureza incompatível)',amount,direction:t.direction};return {kind,label:raw,amount,direction:t.direction}}
function renderDRE(){const {start,end}=dreRange();if(start>end){$('dreRows').innerHTML='<tr><td class="negative">A data inicial não pode ser posterior à data final.</td></tr>';return}const a=txs.filter(t=>t.status==='paid'&&(t.paid_at||t.due_date)>=start&&(t.paid_at||t.due_date)<=end),classified=a.map(classifyDRE);const sum=k=>classified.filter(x=>x.kind===k).reduce((v,x)=>v+x.amount,0);const opRevenue=sum('operatingRevenue'),direct=sum('directCost'),opExpense=sum('operatingExpense'),finRevenue=sum('financialRevenue')+sum('otherRevenue'),finExpense=sum('financialExpense');const gross=opRevenue-direct,operating=gross-opExpense,preTax=operating+finRevenue-finExpense,investment=classified.filter(x=>x.kind==='investment').reduce((v,x)=>v+(x.direction==='income'?x.amount:-x.amount),0),financing=classified.filter(x=>x.kind==='financing').reduce((v,x)=>v+(x.direction==='income'?x.amount:-x.amount),0),unclassified=classified.filter(x=>x.kind==='unclassified');const rows=[['Receita operacional bruta',opRevenue],['(-) Custos diretos e CMV',-direct],['Resultado bruto',gross],['(-) Despesas operacionais',-opExpense],['Resultado operacional',operating],['(+) Receitas financeiras e outras receitas',finRevenue],['(-) Despesas financeiras',-finExpense],['Resultado antes dos tributos',preTax],['Investimentos (fora do resultado)',investment],['Financiamentos (fora do resultado)',financing]];const margin=opRevenue?operating/opRevenue*100:0;rows.push(['Margem operacional',margin,'pct']);const detail=Object.entries(classified.filter(x=>x.kind!=='unclassified').reduce((m,x)=>{const key=x.kind+'|'+x.label;m[key]=(m[key]||0)+(x.amount*(x.kind==='directCost'||x.kind==='operatingExpense'||x.kind==='financialExpense'||x.kind==='investment'&&x.direction==='expense'||x.kind==='financing'&&x.direction==='expense'?-1:1));return m},{})).sort((a,b)=>a[0].localeCompare(b[0]));$('dreRows').innerHTML=rows.map(([n,v,p])=>`<tr><td>${n}</td><td style="text-align:right"><b>${p?Number(v).toFixed(1)+'%':money(v)}</b></td></tr>`).join('')+(detail.length?`<tr><td colspan="2"><b>Detalhamento por grupo de classificação</b></td></tr>`+detail.map(([k,v])=>`<tr><td>${esc(k.split('|')[1])}</td><td style="text-align:right">${money(v)}</td></tr>`).join(''):'')+(unclassified.length?`<tr><td colspan="2" class="negative">Atenção: ${unclassified.length} lançamento(s) sem grupo DRE; total ${money(unclassified.reduce((v,x)=>v+x.amount,0))}. Classifique as categorias antes de interpretar o resultado.</td></tr>`:'')}

function accountBalance(bank){const movements=txs.filter(t=>t.status==='paid'&&t.bank_account_id===bank.id&&(t.paid_at||t.due_date)>=bank.opening_date).reduce((s,t)=>s+(t.direction==='income'?1:-1)*Number(t.amount),0);return Number(bank.opening_balance||0)+movements}
function renderBanks(){$('bankCards').innerHTML=banks.map(b=>`<div class="card"><div class="klabel">${esc(b.bank_name||'Instituição financeira')}</div><h3>${esc(b.account_name)}</h3><div class="kvalue">${money(accountBalance(b))}</div><div class="muted">Saldo atual · ${esc(b.account_type)}</div><div style="margin-top:10px"><button class="btn danger" onclick="deleteCompanyRecord('bank_accounts','${b.id}','conta bancária')">Excluir conta</button></div></div>`).join('')||'<div class="empty">Cadastre a primeira conta bancária.</div>'}
const TEMP_RESTORE_COMPANY_NAME='FINCRO PRO — TESTE DE RESTAURAÇÃO — TEMPORÁRIA';
async function deleteTemporaryRestoreCompany(id){const target=companies.find(c=>c.id===id);if(!target||target.legal_name!==TEMP_RESTORE_COMPANY_NAME||target.trade_name!==TEMP_RESTORE_COMPANY_NAME){alert('Por segurança, somente a empresa temporária de teste pode ser excluída por esta opção.');return}if(id===companyId){alert('Selecione outra empresa antes de excluir a empresa temporária.');return}if(companies.length<2){alert('Não é possível excluir a única empresa vinculada à conta.');return}if(!confirm('ATENÇÃO: esta ação excluirá permanentemente a empresa temporária e todos os dados relacionados, inclusive seus registros de auditoria. A empresa de demonstração original e a Luxury for Women não serão selecionadas por esta ação. Deseja continuar?'))return;const typed=prompt('Para confirmar, digite exatamente:\n'+TEMP_RESTORE_COMPANY_NAME);if(typed!==TEMP_RESTORE_COMPANY_NAME){alert('Nome não confere. Nada foi excluído.');return}const {data,error}=await sb.from('companies').delete().eq('id',id).select('id').maybeSingle();if(error){alert('Não foi possível excluir a empresa temporária: '+error.message);return}if(!data){alert('Nenhuma empresa foi excluída. Verifique a permissão de proprietário.');return}companies=companies.filter(c=>c.id!==id);$('companySelect').innerHTML=companies.map(c=>`<option value="${c.id}">${esc(c.trade_name||c.legal_name)}</option>`).join('');$('companySelect').value=companyId;await refreshAll();renderCompanies();alert('Empresa temporária excluída com sucesso.')}
function renderCompanies(){$('companyCards').innerHTML=companies.map(c=>`<div class="card"><b>${esc(c.trade_name||c.legal_name)}</b><div class="muted" style="margin-top:6px">${esc(c.tax_id||'CNPJ não informado')}</div><div class="muted" style="margin-top:8px">${c.id===companyId?'Empresa ativa':'Outra empresa vinculada'}</div>${c.legal_name===TEMP_RESTORE_COMPANY_NAME&&c.trade_name===TEMP_RESTORE_COMPANY_NAME?`<div style="margin-top:12px"><button class="btn danger" onclick="deleteTemporaryRestoreCompany('${c.id}')">Excluir empresa temporária</button></div>`:''}</div>`).join('');$('branchRows').innerHTML=branches.map(b=>`<div class="statrow"><span>${esc(b.name)} ${b.is_headquarters?'(Matriz)':''}</span><div class="actions"><span class="muted">${esc(b.tax_id||'')}</span>${b.is_headquarters?'':'<button class="btn danger" onclick="deleteCompanyRecord(\'branches\',\''+b.id+'\',\'filial\')">Excluir</button>'}</div></div>`).join('')||'<div class="empty">Nenhuma filial cadastrada.</div>'}
function renderContacts(){$('contactRows').innerHTML=contacts.map(c=>`<tr><td>${esc(c.name)}</td><td>${esc(c.contact_type)}</td><td>${esc(c.tax_id||'')}</td><td>${esc(c.email||'')}</td><td>${esc(c.phone||'')}</td><td><button class="btn danger" onclick="deleteCompanyRecord('contacts','${c.id}','contato')">Excluir</button></td></tr>`).join('')||'<tr><td colspan="6" class="empty">Nenhum contato cadastrado.</td></tr>'}
function renderCategories(){$('categoryRows').innerHTML=categories.map(c=>`<div class="statrow"><span>${esc(c.name)} <span class="tag">${c.direction==='income'?'Receita':'Despesa'}</span></span><div class="actions"><select aria-label="Grupo DRE ${esc(c.name)}" onchange="updateDREGroup('${c.id}',this.value)"><option value="" disabled ${!c.dre_group?'selected':''}>Grupo DRE</option>${['Receita operacional','Receita financeira','Outras receitas','Custos diretos','Despesas com pessoal','Despesas administrativas','Despesas operacionais','Despesas financeiras','Investimentos','Financiamento'].map(g=>`<option value="${g}" ${c.dre_group===g?'selected':''}>${g}</option>`).join('')}</select><select aria-label="Classificação DFC ${esc(c.name)}" onchange="updateCashflowGroup('${c.id}',this.value)"><option value="operating" ${(c.cashflow_group||'operating')==='operating'?'selected':''}>Operacional</option><option value="investing" ${c.cashflow_group==='investing'?'selected':''}>Investimento</option><option value="financing" ${c.cashflow_group==='financing'?'selected':''}>Financiamento</option></select><button class="btn danger" onclick="deleteCompanyRecord('financial_categories','${c.id}','categoria')">Excluir</button></div></div>`).join('')||'<div class="empty">Cadastre categorias para classificar os lançamentos.</div>';$('costRows').innerHTML=costs.map(c=>`<div class="statrow"><span>${esc(c.name)} <span class="muted">${esc(c.code||'')}</span></span><button class="btn danger" onclick="deleteCompanyRecord('cost_centers','${c.id}','centro de custo')">Excluir</button></div>`).join('')||'<div class="empty">Nenhum centro de custo.</div>'}
function renderBudgets(){$('budgetRows').innerHTML=budgets.map(b=>{let spent=txs.filter(t=>t.category_id===b.category_id&&(t.paid_at||t.due_date).startsWith(b.period_month.slice(0,7))&&t.status==='paid'&&t.direction==='expense').reduce((s,t)=>s+Number(t.amount),0);return `<tr><td>${b.period_month.slice(0,7)}</td><td>${esc(catName(b.category_id))}</td><td>${money(b.planned_amount)}</td><td>${money(spent)}</td><td class="${spent>b.planned_amount?'negative':'positive'}">${money(b.planned_amount-spent)}</td><td><button class="btn danger" onclick="deleteCompanyRecord('budgets','${b.id}','orçamento')">Excluir</button></td></tr>`}).join('')||'<tr><td colspan="6" class="empty">Nenhum orçamento planejado.</td></tr>'}
function accountTypeLabel(t){return {asset:'Ativo',liability:'Passivo',equity:'Patrimônio líquido',revenue:'Receita',expense:'Despesa'}[t]||t}
function renderAccounting(){if(!$('accountRows'))return;const asOf=$('balanceAsOf')?.value||today();if($('balanceAsOf')&&!$('balanceAsOf').value)$('balanceAsOf').value=asOf;const lines=journalLines.filter(l=>{const e=journalEntries.find(x=>x.id===l.journal_entry_id);return e&&e.status==='posted'&&e.entry_date<=asOf});let sums={};lines.forEach(l=>{sums[l.account_id]??={debit:0,credit:0};sums[l.account_id].debit+=Number(l.debit||0);sums[l.account_id].credit+=Number(l.credit||0)});const bal=a=>{let x=sums[a.id]||{debit:0,credit:0};return ['asset','expense'].includes(a.account_type)?x.debit-x.credit:x.credit-x.debit};const assets=ledgerAccounts.filter(a=>a.account_type==='asset').reduce((s,a)=>s+bal(a),0),liabs=ledgerAccounts.filter(a=>a.account_type==='liability').reduce((s,a)=>s+bal(a),0),equity=ledgerAccounts.filter(a=>a.account_type==='equity').reduce((s,a)=>s+bal(a),0),revenue=ledgerAccounts.filter(a=>a.account_type==='revenue').reduce((s,a)=>s+bal(a),0),expense=ledgerAccounts.filter(a=>a.account_type==='expense').reduce((s,a)=>s+bal(a),0),result=revenue-expense;$('accAssets').textContent=money(assets);$('accLiabilities').textContent=money(liabs);$('accEquity').textContent=money(equity);$('accResult').textContent=money(result);let rows=[];for(const [type,label] of [['asset','ATIVO'],['liability','PASSIVO'],['equity','PATRIMÔNIO LÍQUIDO']]){rows.push(`<tr><td colspan="3"><b>${label}</b></td></tr>`);ledgerAccounts.filter(a=>a.account_type===type).forEach(a=>rows.push(`<tr><td>${label}</td><td>${esc(a.code)} · ${esc(a.name)}</td><td>${money(bal(a))}</td></tr>`))}rows.push(`<tr><td>PATRIMÔNIO LÍQUIDO</td><td>Resultado acumulado (receitas menos despesas)</td><td>${money(result)}</td></tr>`);$('balanceRows').innerHTML=rows.join('')||'<tr><td colspan="3" class="empty">Cadastre contas e lançamentos contábeis.</td></tr>';let diff=assets-(liabs+equity+result);$('balanceCheck').textContent=`Conferência: Ativo − (Passivo + Patrimônio líquido + Resultado) = ${money(diff)}. ${Math.abs(diff)<0.01?'Balanço equilibrado.':'Diferença identificada; confira os lançamentos e o plano de contas.'}`;$('balanceCheck').className=Math.abs(diff)<0.01?'positive':'negative';$('accountRows').innerHTML=ledgerAccounts.slice().sort((a,b)=>a.code.localeCompare(b.code)).map(a=>`<tr><td>${esc(a.code)}</td><td>${esc(a.name)}</td><td>${accountTypeLabel(a.account_type)}</td><td><button class="btn danger" onclick="deleteCompanyRecord('chart_of_accounts','${a.id}','conta contábil')">Excluir</button></td></tr>`).join('')||'<tr><td colspan="4" class="empty">Nenhuma conta cadastrada.</td></tr>';$('journalRows').innerHTML=journalEntries.slice().sort((a,b)=>b.entry_date.localeCompare(a.entry_date)).map(e=>{let ls=journalLines.filter(l=>l.journal_entry_id===e.id),debit=ls.reduce((s,l)=>s+Number(l.debit||0),0),credit=ls.reduce((s,l)=>s+Number(l.credit||0),0);return `<tr><td>${fmt(e.entry_date)}</td><td>${esc(e.description)}</td><td>${money(debit)}</td><td>${money(credit)}</td><td><span class="tag">${esc(e.status)}</span></td></tr>`}).join('')||'<tr><td colspan="5" class="empty">Nenhum lançamento contábil.</td></tr>'}
async function seedChartOfAccounts(){if(ledgerAccounts.length&&!confirm('Já existem contas cadastradas. Deseja adicionar as contas básicas que ainda não existem?'))return;const base=[['1.1.01','Caixa','asset'],['1.1.02','Bancos conta movimento','asset'],['1.1.03','Clientes a receber','asset'],['1.1.04','Estoques','asset'],['2.1.01','Fornecedores','liability'],['2.1.02','Obrigações tributárias','liability'],['2.1.03','Salários e encargos a pagar','liability'],['2.2.01','Empréstimos e financiamentos','liability'],['2.3.01','Capital social','equity'],['2.3.02','Lucros ou prejuízos acumulados','equity'],['3.1.01','Receita de vendas','revenue'],['3.1.02','Receita de serviços','revenue'],['4.1.01','Custos dos produtos vendidos','expense'],['4.2.01','Despesas administrativas','expense'],['4.2.02','Despesas comerciais','expense'],['4.2.03','Despesas financeiras','expense']];const rows=base.map(([code,name,account_type])=>({company_id:companyId,code,name,account_type}));const {error}=await sb.from('chart_of_accounts').upsert(rows,{onConflict:'company_id,code',ignoreDuplicates:true});if(error){alert(error.message);return}await refreshAll();alert('Plano de contas básico incluído. Revise e complemente conforme a orientação do contador.')}
function addLedgerAccount(){modal('Nova conta contábil',field('code','Código da conta')+field('name','Nome da conta')+field('account_type','Natureza','select',true,[{value:'asset',label:'Ativo'},{value:'liability',label:'Passivo'},{value:'equity',label:'Patrimônio líquido'},{value:'revenue',label:'Receita'},{value:'expense',label:'Despesa'}]),async f=>{let {error}=await sb.from('chart_of_accounts').insert({company_id:companyId,code:f.get('code').trim(),name:f.get('name').trim(),account_type:f.get('account_type')});if(error)throw error})}
function addJournalEntry(){if(ledgerAccounts.length<2){alert('Cadastre pelo menos duas contas no plano de contas antes de lançar.');return}const opts=ledgerAccounts.slice().sort((a,b)=>a.code.localeCompare(b.code)).map(a=>({value:a.id,label:`${a.code} · ${a.name}`}));modal('Novo lançamento contábil',field('entry_date','Data','date')+field('description','Histórico','text',true,null,true)+field('debit_account','Conta debitada','select',true,opts)+field('credit_account','Conta creditada','select',true,opts)+field('amount','Valor (R$)','number')+`<div class="field span2"><label>Partida dobrada: o mesmo valor será debitado e creditado.</label><div class="muted">O sistema valida o equilíbrio e a empresa das contas antes de gravar.</div></div>`,async f=>{const debit=f.get('debit_account'),credit=f.get('credit_account'),amount=Number(f.get('amount'));if(debit===credit)throw new Error('Selecione contas diferentes para débito e crédito.');if(!(amount>0))throw new Error('Informe um valor maior que zero.');const {error}=await sb.rpc('fincro_post_journal_entry',{p_company_id:companyId,p_entry_date:f.get('entry_date')||today(),p_description:f.get('description'),p_lines:[{account_id:debit,debit:amount,credit:0},{account_id:credit,debit:0,credit:amount}]});if(error)throw error})}
function exportBalanceCSV(){const asOf=$('balanceAsOf')?.value||today(),lines=journalLines.filter(l=>{const e=journalEntries.find(x=>x.id===l.journal_entry_id);return e&&e.status==='posted'&&e.entry_date<=asOf}),rows=[['Código','Conta','Natureza','Saldo (R$)']],balance=a=>{const x=lines.filter(l=>l.account_id===a.id).reduce((v,l)=>({debit:v.debit+Number(l.debit||0),credit:v.credit+Number(l.credit||0)}),{debit:0,credit:0});return ['asset','expense'].includes(a.account_type)?x.debit-x.credit:x.credit-x.debit};ledgerAccounts.forEach(a=>rows.push([a.code,a.name,accountTypeLabel(a.account_type),balance(a).toFixed(2).replace('.',',')]));const assets=ledgerAccounts.filter(a=>a.account_type==='asset').reduce((s,a)=>s+balance(a),0),liabs=ledgerAccounts.filter(a=>a.account_type==='liability').reduce((s,a)=>s+balance(a),0),equity=ledgerAccounts.filter(a=>a.account_type==='equity').reduce((s,a)=>s+balance(a),0),revenue=ledgerAccounts.filter(a=>a.account_type==='revenue').reduce((s,a)=>s+balance(a),0),expense=ledgerAccounts.filter(a=>a.account_type==='expense').reduce((s,a)=>s+balance(a),0),result=revenue-expense;rows.push(['','','ATIVO TOTAL',assets.toFixed(2).replace('.',',')],['','','PASSIVO TOTAL',liabs.toFixed(2).replace('.',',')],['','','PATRIMÔNIO LÍQUIDO',equity.toFixed(2).replace('.',',')],['','','RESULTADO ACUMULADO',result.toFixed(2).replace('.',',')],['','','CONFERÊNCIA', (assets-liabs-equity-result).toFixed(2).replace('.',',')]);const csv='\ufeff'+rows.map(r=>r.map(v=>'"'+String(v??'').replaceAll('"','""')+'"').join(';')).join('\n'),a=document.createElement('a'),u=URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8'}));a.href=u;a.download='fincro-balanco-patrimonial.csv';a.click();URL.revokeObjectURL(u)}
function fillOFXAccounts(){$('ofxAccount').innerHTML=banks.map(b=>`<option value="${b.id}">${esc(b.account_name)}</option>`).join('')}
function modal(title,fields,submit){$('modalTitle').textContent=title;$('modalFields').innerHTML=fields;$('modalbg').classList.add('open');$('modalForm').onsubmit=async e=>{e.preventDefault();try{await submit(new FormData(e.target));closeModal();await refreshAll()}catch(err){alert(err.message||err)}}}
function closeModal(){$('modalbg').classList.remove('open')}
function field(name,label,type='text',required=true,options=null,span=false){let inp=type==='select'?`<select name="${name}" ${required?'required':''}>${options.map(o=>`<option value="${esc(o.value)}">${esc(o.label)}</option>`).join('')}</select>`:`<input name="${name}" type="${type}" ${required?'required':''}>`;return `<div class="field ${span?'span2':''}"><label>${label}</label>${inp}</div>`}
function opt(items,empty='— selecione —'){return [{value:'',label:empty},...items.map(x=>({value:x.id,label:x.name||x.account_name}))]}
const paymentMethodOptions=[{value:'pix',label:'PIX'},{value:'transfer',label:'Transferência bancária'},{value:'cash',label:'Dinheiro'},{value:'debit_card',label:'Cartão de débito'},{value:'credit_card',label:'Cartão de crédito'},{value:'boleto',label:'Boleto'},{value:'check',label:'Cheque'},{value:'other',label:'Outro'}];
function openTx(){modal('Novo lançamento',field('description','Descrição','text',true,null,true)+field('direction','Tipo','select',true,[{value:'expense',label:'Despesa / a pagar'},{value:'income',label:'Receita / a receber'}])+field('amount','Valor (R$)','number')+field('due_date','Vencimento','date')+field('status','Status','select',true,[{value:'open',label:'Em aberto'},{value:'paid',label:'Pago / Recebido'}])+field('category_id','Categoria','select',false,opt(categories.map(c=>({...c,name:c.name}))))+field('branch_id','Filial','select',false,opt(branches))+field('bank_account_id','Conta bancária','select',false,opt(banks,'Sem conta vinculada'))+field('contact_id','Cliente / fornecedor','select',false,opt(contacts))+field('payment_method','Método de pagamento','select',false,[{value:'',label:'Não informado'},...paymentMethodOptions])+field('notes','Observações','text',false,null,true),async f=>{let status=f.get('status');let {error}=await sb.from('financial_transactions').insert({company_id:companyId,description:f.get('description'),direction:f.get('direction'),amount:Number(f.get('amount')),due_date:f.get('due_date'),issue_date:today(),status,paid_at:status==='paid'?today():null,category_id:f.get('category_id')||null,branch_id:f.get('branch_id')||null,bank_account_id:f.get('bank_account_id')||null,contact_id:f.get('contact_id')||null,payment_method:f.get('payment_method')||null,notes:f.get('notes')||null});if(error)throw error})}
async function addCompany(first=false){modal('Cadastrar empresa',field('legal_name','Razão social','text',true,null,true)+field('trade_name','Nome fantasia','text',false)+field('tax_id','CNPJ','text',false)+field('branch_name','Nome da matriz / unidade inicial','text',true),async f=>{let {data,error}=await sb.from('companies').insert({owner_id:user.id,legal_name:f.get('legal_name'),trade_name:f.get('trade_name')||null,tax_id:f.get('tax_id')||null}).select().single();if(error)throw error;let {error:me}=await sb.from('company_members').insert({company_id:data.id,user_id:user.id,role:'owner'});if(me)throw me;let {error:br}=await sb.from('branches').insert({company_id:data.id,name:f.get('branch_name'),is_headquarters:true});if(br)throw br;companies.push(data);companyId=data.id;let seed=[['Vendas','income','Receita operacional'],['Serviços','income','Receita operacional'],['Fornecedores','expense','Custos diretos'],['Folha de pagamento','expense','Despesas operacionais'],['Aluguel','expense','Despesas operacionais'],['Impostos','expense','Impostos'],['Marketing','expense','Despesas operacionais'],['Despesas administrativas','expense','Despesas operacionais']];await sb.from('financial_categories').insert(seed.map(x=>({company_id:data.id,name:x[0],direction:x[1],dre_group:x[2]})));await sb.from('bank_accounts').insert({company_id:data.id,account_name:'Conta principal',account_type:'checking',opening_balance:0,opening_date:today()});$('companySelect').innerHTML=companies.map(c=>`<option value="${c.id}">${esc(c.trade_name||c.legal_name)}</option>`).join('');$('companySelect').value=companyId;await refreshAll()});if(first)$('pageSub').textContent='Cadastre sua primeira empresa para começar.'}
function addBranch(){modal('Nova filial',field('name','Nome da filial')+field('tax_id','CNPJ','text',false)+field('state_registration','Inscrição estadual','text',false),async f=>{let {error}=await sb.from('branches').insert({company_id:companyId,name:f.get('name'),tax_id:f.get('tax_id')||null,state_registration:f.get('state_registration')||null});if(error)throw error})}
function addBank(){modal('Nova conta bancária',field('account_name','Nome da conta')+field('bank_name','Banco / instituição','text',false)+field('account_type','Tipo','select',true,['checking','savings','cash','investment','other'].map(x=>({value:x,label:x})))+field('opening_balance','Saldo inicial (R$)','number')+field('opening_date','Data do saldo inicial','date'),async f=>{let {error}=await sb.from('bank_accounts').insert({company_id:companyId,account_name:f.get('account_name'),bank_name:f.get('bank_name')||null,account_type:f.get('account_type'),opening_balance:Number(f.get('opening_balance')||0),opening_date:f.get('opening_date')||today()});if(error)throw error})}
function addContact(){modal('Novo cliente / fornecedor',field('name','Nome / Razão social')+field('contact_type','Tipo','select',true,['customer','supplier','both'].map(x=>({value:x,label:x})))+field('tax_id','CPF / CNPJ','text',false)+field('email','E-mail','email',false)+field('phone','Telefone','text',false),async f=>{let {error}=await sb.from('contacts').insert({company_id:companyId,name:f.get('name'),contact_type:f.get('contact_type'),tax_id:f.get('tax_id')||null,email:f.get('email')||null,phone:f.get('phone')||null});if(error)throw error})}
function addCategory(){modal('Nova categoria',field('name','Nome')+field('direction','Natureza','select',true,[{value:'income',label:'Receita'},{value:'expense',label:'Despesa'}])+field('dre_group','Grupo DRE','text',false)+field('cashflow_group','Grupo da DFC','select',true,[{value:'operating',label:'Operacional'},{value:'investing',label:'Investimento'},{value:'financing',label:'Financiamento'}]),async f=>{let {error}=await sb.from('financial_categories').insert({company_id:companyId,name:f.get('name'),direction:f.get('direction'),dre_group:f.get('dre_group')||null,cashflow_group:f.get('cashflow_group')||'operating'});if(error)throw error})}
function addCostCenter(){modal('Novo centro de custo',field('name','Nome')+field('code','Código','text',false),async f=>{let {error}=await sb.from('cost_centers').insert({company_id:companyId,name:f.get('name'),code:f.get('code')||null});if(error)throw error})}
function addBudget(){modal('Novo orçamento',field('period_month','Competência','date')+field('category_id','Categoria','select',true,opt(categories.filter(c=>c.direction==='expense')))+field('planned_amount','Valor planejado (R$)','number'),async f=>{let {error}=await sb.from('budgets').insert({company_id:companyId,period_month:f.get('period_month').slice(0,7)+'-01',category_id:f.get('category_id'),planned_amount:Number(f.get('planned_amount'))});if(error)throw error})}
$('ofxFile').addEventListener('change',async e=>{let file=e.target.files[0];if(!file)return;let txt=await file.text();ofxParsed=parseOFX(txt);$('ofxPreview').innerHTML=`<table><thead><tr><th>Data</th><th>Descrição</th><th>Valor</th><th>Identificador</th></tr></thead><tbody>${ofxParsed.map(x=>`<tr><td>${fmt(x.posted_at)}</td><td>${esc(x.description)}</td><td>${money(x.amount)}</td><td>${esc(x.fit_id||'')}</td></tr>`).join('')}</tbody></table>`;let {data:existing}=await sb.from('bank_statement_lines').select('fingerprint').eq('bank_account_id',$('ofxAccount').value);let seen=new Set((existing||[]).map(x=>x.fingerprint));let duplicate=ofxParsed.filter(x=>seen.has(x.fingerprint)).length;$('ofxSave').classList.toggle('hidden',!ofxParsed.length);$('ofxPreview').insertAdjacentHTML('beforeend',`<p class="muted">${ofxParsed.length} linhas lidas · ${duplicate} duplicidades identificadas previamente. As duplicidades serão ignoradas.</p>`)});
function parseOFX(text){const source=String(text||'').replace(/\r/g,'').replace(/\u0000/g,'');const blocks=source.match(/<STMTTRN\b[^>]*>[\s\S]*?(?=<STMTTRN\b|<\/BANKTRANLIST>|$)/gi)||[];const get=(block,tag)=>{const m=block.match(new RegExp('<'+tag+'\\s*>\\s*([^<\\r\\n]*)','i'));return (m?.[1]||'').trim()};return blocks.map(b=>{const rawDate=get(b,'DTPOSTED').replace(/[^0-9]/g,'').slice(0,8);const posted=rawDate.length===8?`${rawDate.slice(0,4)}-${rawDate.slice(4,6)}-${rawDate.slice(6,8)}`:null;const rawAmount=get(b,'TRNAMT').replace(/,/g,'.');const amount=Number(rawAmount);if(!posted||!Number.isFinite(amount))return null;const name=get(b,'NAME'),memo=get(b,'MEMO'),description=(name||memo||'Movimentação bancária').replace(/[\u0000-\u001f]/g,' ').slice(0,500);const fit=get(b,'FITID')||null;const fingerprint=fit||`${posted}|${amount.toFixed(2)}|${description.toLocaleLowerCase('pt-BR')}`;return {posted_at:posted,amount,description,fit_id:fit,external_id:fit,fingerprint,raw_data:{block:b}}}).filter(Boolean)}
async function saveOFX(){const bank=$('ofxAccount').value;if(!bank||!ofxParsed.length){alert('Selecione uma conta e um arquivo OFX válido.');return}const {data:existing,error:readError}=await sb.from('bank_statement_lines').select('fingerprint').eq('bank_account_id',bank);if(readError){alert(readError.message);return}const seen=new Set((existing||[]).map(x=>x.fingerprint));const fresh=ofxParsed.filter(x=>!seen.has(x.fingerprint));if(!fresh.length){alert('Todas as linhas deste arquivo já foram importadas.');return}const file=$('ofxFile').files[0];const {data:imp,error}=await sb.from('bank_imports').insert({company_id:companyId,bank_account_id:bank,file_name:file?.name||'extrato.ofx',line_count:fresh.length}).select().single();if(error){alert(error.message);return}const rows=fresh.map(x=>({...x,company_id:companyId,bank_account_id:bank,import_id:imp.id}));const {error:er}=await sb.from('bank_statement_lines').upsert(rows,{onConflict:'bank_account_id,fingerprint',ignoreDuplicates:true});if(er){alert(er.message);return}alert(`Importação concluída: ${fresh.length} linhas novas; ${ofxParsed.length-fresh.length} duplicadas ignoradas.`);ofxParsed=[];await refreshAll();$('ofxPreview').innerHTML='';$('ofxSave').classList.add('hidden');$('ofxFile').value=''}
function renderReconciliation(){const arr=statementLines.filter(x=>x.reconciliation_status==='unmatched');$('reconcileRows').innerHTML=arr.map(x=>{const candidates=txs.filter(t=>t.status!=='cancelled'&&t.direction===(Number(x.amount)>=0?'income':'expense')&&Math.abs(Number(t.amount)-Math.abs(Number(x.amount)))<0.005);return `<tr><td>${fmt(x.posted_at)}</td><td>${esc(x.description)}</td><td class="${Number(x.amount)>=0?'positive':'negative'}">${money(x.amount)}</td><td><select id="match-${x.id}" class="toolbar" style="max-width:300px"><option value="">Selecione um lançamento compatível</option>${candidates.map(t=>`<option value="${t.id}">${esc(t.description)} · ${money(t.amount)} · ${fmt(t.due_date)}</option>`).join('')}</select></td><td><button class="btn" ${candidates.length?'':'disabled'} onclick="matchLine('${x.id}')">Conciliar</button></td></tr>`}).join('')||'<tr><td colspan="5" class="empty">Nenhuma linha pendente de conciliação.</td></tr>'}
async function matchLine(id){const tid=$('match-'+id)?.value;if(!tid){alert('Selecione um lançamento compatível com o valor e a natureza do extrato.');return}const {error}=await sb.rpc('fincro_reconcile_statement_line',{p_line_id:id,p_transaction_id:tid});if(error){alert('Não foi possível conciliar: '+error.message);return}await refreshAll()}
function renderRecurring(){$('recurringRows').innerHTML=recurring.map(r=>`<tr><td>${esc(r.description)}</td><td>${r.direction==='income'?'Receita':'Despesa'}</td><td>${esc(r.frequency)}</td><td>${fmt(r.next_due_date)}</td><td>${money(r.amount)}</td><td><button class="btn" onclick="generateRecurring('${r.id}')">Gerar lançamento</button> <button class="btn danger" onclick="deleteCompanyRecord('recurring_rules','${r.id}','recorrência')">Excluir</button></td></tr>`).join('')||'<tr><td colspan="6" class="empty">Nenhuma recorrência cadastrada.</td></tr>'}
function addRecurring(){modal('Nova recorrência',field('description','Descrição','text',true,null,true)+field('direction','Tipo','select',true,[{value:'expense',label:'Despesa'},{value:'income',label:'Receita'}])+field('amount','Valor (R$)','number')+field('frequency','Frequência','select',true,[{value:'weekly',label:'Semanal'},{value:'monthly',label:'Mensal'},{value:'quarterly',label:'Trimestral'},{value:'yearly',label:'Anual'}])+field('next_due_date','Próximo vencimento','date')+field('category_id','Categoria','select',false,opt(categories)),async f=>{let {error}=await sb.from('recurring_rules').insert({company_id:companyId,description:f.get('description'),direction:f.get('direction'),amount:Number(f.get('amount')),frequency:f.get('frequency'),next_due_date:f.get('next_due_date'),category_id:f.get('category_id')||null});if(error)throw error})}
async function generateRecurring(id){const rule=recurring.find(r=>r.id===id);if(!rule)return;const {error}=await sb.rpc('fincro_generate_recurring_transaction',{p_rule_id:id,p_expected_due_date:rule.next_due_date});if(error){alert('Não foi possível gerar a recorrência: '+error.message);return}await refreshAll();alert('Lançamento recorrente gerado com sucesso.')}
function exportCSV(){let rows=[['Descrição','Natureza','Valor','Categoria','Vencimento','Status'],...txs.map(t=>[t.description,t.direction,t.amount,catName(t.category_id),t.due_date,t.status])],csv='\ufeff'+rows.map(r=>r.map(v=>'"'+String(v??'').replaceAll('"','""')+'"').join(';')).join('\n'),a=document.createElement('a'),u=URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8'}));a.href=u;a.download='fincro-lancamentos.csv';a.click();URL.revokeObjectURL(u)}

async function deleteCompanyRecord(table,id,label){
 if(!confirm(`Deseja excluir este(a) ${label}? Se houver registros vinculados, a exclusão será bloqueada para preservar o histórico.`))return;
 const {error}=await sb.from(table).delete().eq('id',id).eq('company_id',companyId);
 if(error){alert(`Não foi possível excluir ${label}: ${error.message}\n\nSe houver lançamentos vinculados, reclassifique-os ou mantenha o cadastro para preservar o histórico.`);return}
 await refreshAll();
}
function openResetCompany(){
 const company=companies.find(c=>c.id===companyId);if(!company)return;const label=company.trade_name||company.legal_name;
 modal('Apagar todos os dados da empresa',`<div class="notice span2">ATENÇÃO: ação irreversível. Faça um backup antes. Serão apagados lançamentos, extratos, categorias, contas, centros de custo, contatos, funcionários, estoque, folha, tributos e filiais. A empresa e o acesso do proprietário serão preservados.</div>${field('confirmation','Digite exatamente o nome da empresa para confirmar','text',true,null,true)}<div class="muted span2">Empresa: <b>${esc(label)}</b></div>`,async f=>{
  const typed=f.get('confirmation').trim();if(typed!==label)throw new Error('Nome incorreto. Nenhum dado foi apagado.');
  const {data,error}=await sb.rpc('fincro_reset_company_data',{p_company_id:companyId,p_confirmation:typed});if(error)throw error;
  await refreshAll();alert(`Dados operacionais apagados. Registros removidos: ${data?.deleted_rows??'—'}. Empresa e acesso preservados.`);
 });
}
const BACKUP_TABLES=['branches','contacts','cost_centers','financial_categories','bank_accounts','chart_of_accounts','employees','inventory_products','recurring_rules','financial_transactions','budgets','bank_imports','bank_statement_lines','journal_entries','journal_lines','payroll_runs','payroll_items','inventory_movements','tax_obligations','document_attachments'];
async function downloadBackup(){
 const status=$('backupStatus');status.textContent='Preparando backup...';const button=$('backupDownloadBtn');if(button)button.disabled=true;
 try{const company=companies.find(c=>c.id===companyId),tables={};for(const table of BACKUP_TABLES){let all=[],start=0;while(true){const {data,error}=await sb.from(table).select('*').eq('company_id',companyId).range(start,start+999);if(error)throw new Error(`${table}: ${error.message}`);all=all.concat(data||[]);if(!data||data.length<1000)break;start+=1000;}tables[table]=all;}
  const payload={app:'FINCRO PRO',backupVersion:1,exportedAt:new Date().toISOString(),company:{id:companyId,legal_name:company?.legal_name,trade_name:company?.trade_name},tables};
  const blob=new Blob([JSON.stringify(payload,null,2)],{type:'application/json'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=`fincro-backup-${(company?.trade_name||company?.legal_name||'empresa').toLowerCase().replace(/[^a-z0-9]+/g,'-')}-${today()}.json`;a.click();URL.revokeObjectURL(url);status.textContent='Backup gerado. Guarde o arquivo em local seguro.';
 }catch(e){status.textContent='Falha no backup: '+e.message;alert(status.textContent)}finally{const button=$('backupDownloadBtn');if(button)button.disabled=false;}
}
async function restoreBackup(event){
 const file=event.target.files?.[0];if(!file)return;
 const status=$('backupStatus');
 try{
  if(file.size>50*1024*1024)throw new Error('O arquivo ultrapassa o limite de 50 MB.');
  const payload=JSON.parse(await file.text());
  if(payload.app!=='FINCRO PRO'||payload.backupVersion!==1||!payload.tables||typeof payload.tables!=='object'||Array.isArray(payload.tables))throw new Error('Arquivo inválido ou versão de backup não compatível.');
  const company=companies.find(c=>c.id===companyId);
  if(!company)throw new Error('Selecione uma empresa antes de restaurar.');
  const targetName=company.trade_name||company.legal_name;
  const sourceName=payload.company?.trade_name||payload.company?.legal_name||'empresa do backup';
  const tableSet=new Set(BACKUP_TABLES);
  for(const key of Object.keys(payload.tables)){if(!tableSet.has(key))throw new Error(`O backup contém uma tabela não reconhecida: ${key}.`);}
  let expected=0;
  for(const table of BACKUP_TABLES){
   const rows=payload.tables[table]??[];
   if(!Array.isArray(rows))throw new Error(`Estrutura inválida na tabela ${table}.`);
   for(const row of rows){if(!row||typeof row!=='object'||Array.isArray(row)||!row.id)throw new Error(`Registro inválido na tabela ${table}.`);}
   expected+=rows.length;
  }
  if(expected>100000)throw new Error('O backup contém mais de 100.000 registros. Divida o processo ou solicite suporte.');
  if(!confirm(`Backup de origem: ${sourceName}\nDestino: ${targetName}\nRegistros previstos: ${expected}\n\nA restauração NÃO apaga os dados atuais. Registros com o mesmo ID serão atualizados. Categorias existentes com mesmo nome e natureza serão reaproveitadas, preservando seus vínculos. Deseja continuar?`))return;
  const typed=prompt(`Para confirmar a restauração, digite exatamente o nome da empresa de DESTINO:\n${targetName}`);
  if(typed!==targetName)throw new Error('Confirmação incorreta. Nenhum registro foi restaurado.');
  status.textContent='Validando backup...';
  let total=0;
  // Categorias são únicas por empresa + nome + natureza. A empresa nova já possui
  // categorias padrão; mapeamos os IDs do backup para os IDs existentes antes
  // de restaurar os lançamentos, orçamentos e recorrências que as referenciam.
  const categoryIdMap={};
  const backupCategories=payload.tables.financial_categories||[];
  if(backupCategories.length){
   const {data:existingCategories,error:catReadError}=await sb.from('financial_categories').select('id,name,direction').eq('company_id',companyId);
   if(catReadError)throw new Error(`financial_categories: ${catReadError.message}`);
   const existingByKey=new Map((existingCategories||[]).map(c=>[`${c.name}::${c.direction}`,c.id]));
   const mappedCategories=backupCategories.map(row=>{
    const existingId=existingByKey.get(`${row.name}::${row.direction}`);
    const mappedId=existingId||row.id;
    categoryIdMap[row.id]=mappedId;
    return {...row,id:mappedId,company_id:companyId};
   });
   for(let i=0;i<mappedCategories.length;i+=100){
    status.textContent=`Restaurando categorias: ${Math.min(i+100,mappedCategories.length)} de ${mappedCategories.length}...`;
    const {error}=await sb.from('financial_categories').upsert(mappedCategories.slice(i,i+100),{onConflict:'id'});
    if(error)throw new Error(`financial_categories: ${error.message}. A restauração pode ter sido parcial; corrija o problema e tente novamente.`);
    total+=Math.min(100,mappedCategories.length-i);
   }
  }
  const orderedTables=BACKUP_TABLES.filter(t=>t!=='financial_categories');
  for(const table of orderedTables){
   const rows=payload.tables[table]||[];
   if(!rows.length)continue;
   const safeRows=[...rows].map(row=>{
    const next={...row,company_id:companyId};
    if(categoryIdMap[row.category_id])next.category_id=categoryIdMap[row.category_id];
    if(table==='chart_of_accounts')return next;
    return next;
   });
   if(table==='chart_of_accounts')safeRows.sort((a,b)=>(a.parent_id?1:0)-(b.parent_id?1:0));
   for(let i=0;i<safeRows.length;i+=100){
    status.textContent=`Restaurando ${table}: ${Math.min(i+100,safeRows.length)} de ${safeRows.length}...`;
    const {error}=await sb.from(table).upsert(safeRows.slice(i,i+100),{onConflict:'id'});
    if(error)throw new Error(`${table}: ${error.message}. A restauração pode ter sido parcial; corrija o problema e tente novamente.`);
    total+=Math.min(100,safeRows.length-i);
   }
  }
  await refreshAll();
  status.textContent=`Restauração concluída: ${total} registros processados para ${targetName}.`;
  alert(status.textContent);
 }catch(e){status.textContent='Falha na restauração: '+e.message;alert(status.textContent)}
 finally{event.target.value='';}
}

// Ambiente demonstrativo isolado: cria uma empresa separada e registros claramente fictícios.
const DEMO_COMPANY_NAME='FINCRO PRO — EMPRESA DEMONSTRAÇÃO (DADOS FICTÍCIOS)';
function isDemoCompany(){const c=companies.find(x=>x.id===companyId);return !!c&&((c.trade_name||'')===DEMO_COMPANY_NAME||(c.legal_name||'')===DEMO_COMPANY_NAME)}
function syncDemoControls(){const visible=isDemoCompany()?'inline-flex':'none';const b=$('clearDemoBtn');if(b)b.style.display=visible;const bs=$('clearDemoBtnSettings');if(bs)bs.style.display=visible}
async function insertDemo(table,rows){if(!rows.length)return [];const {data,error}=await sb.from(table).insert(rows).select();if(error)throw new Error(table+': '+error.message);return data||[]}
async function createDemoEnvironment(){
 const existing=companies.find(c=>(c.trade_name||c.legal_name)===DEMO_COMPANY_NAME);
 if(existing){companyId=existing.id;$('companySelect').value=companyId;await refreshAll();if(branches.length||categories.length||txs.length||contacts.length||employees.length||products.length||taxObligations.length){alert('O ambiente demonstrativo já contém dados. Ele foi aberto para continuar os testes. Para recriar a massa de dados, use Limpar demonstração e depois Dados de teste.');return}}
 else if(!confirm('Será criada uma EMPRESA SEPARADA com dados 100% fictícios. Nenhum registro da sua empresa atual será alterado. Deseja continuar?'))return;
 const demoBtn=document.querySelector('button[onclick="createDemoEnvironment()"]');if(demoBtn){demoBtn.disabled=true;demoBtn.textContent='Criando demonstração…'}
 let demoCompanyId=existing?.id||null;
 try{
  let co=existing;
  if(!existing){const created=await sb.from('companies').insert({owner_id:user.id,legal_name:DEMO_COMPANY_NAME,trade_name:DEMO_COMPANY_NAME,tax_id:null}).select().single();if(created.error)throw created.error;co=created.data;demoCompanyId=co.id;const {error:me}=await sb.from('company_members').insert({company_id:demoCompanyId,user_id:user.id,role:'owner'});if(me)throw me;}
  const now=today(),m=month(),prior=new Date();prior.setMonth(prior.getMonth()-1);const pm=prior.toISOString().slice(0,7);
  const [br]=await insertDemo('branches',[{company_id:demoCompanyId,name:'Matriz Demonstrativa',is_headquarters:true}]);
  const cats=await insertDemo('financial_categories',[
   {company_id:demoCompanyId,name:'Vendas de produtos',direction:'income',dre_group:'Receita operacional',cashflow_group:'operating'},
   {company_id:demoCompanyId,name:'Serviços',direction:'income',dre_group:'Receita operacional',cashflow_group:'operating'},
   {company_id:demoCompanyId,name:'Fornecedores e matéria-prima',direction:'expense',dre_group:'Custos diretos',cashflow_group:'operating'},
   {company_id:demoCompanyId,name:'Folha de pagamento',direction:'expense',dre_group:'Despesas com pessoal',cashflow_group:'operating'},
   {company_id:demoCompanyId,name:'Aluguel e estrutura',direction:'expense',dre_group:'Despesas administrativas',cashflow_group:'operating'},
   {company_id:demoCompanyId,name:'Equipamentos',direction:'expense',dre_group:'Investimentos',cashflow_group:'investing'},
   {company_id:demoCompanyId,name:'Empréstimos',direction:'income',dre_group:'Financiamento',cashflow_group:'financing'}
  ]);
  const cat=(name)=>cats.find(x=>x.name===name)?.id||null;
  const [bank]=await insertDemo('bank_accounts',[{company_id:demoCompanyId,account_name:'Conta Corrente — Demonstração',bank_name:'Banco Exemplo (fictício)',account_type:'checking',opening_balance:18500,opening_date:pm+'-01'}]);
  const contacts=await insertDemo('contacts',[
   {company_id:demoCompanyId,name:'Cliente Modelo Comércio Ltda.',contact_type:'customer',email:'cliente.demo@example.com',phone:'(11) 90000-0001'},
   {company_id:demoCompanyId,name:'Fornecedor Exemplo de Insumos',contact_type:'supplier',email:'fornecedor.demo@example.com',phone:'(11) 90000-0002'},
   {company_id:demoCompanyId,name:'Cliente Demonstração Varejo',contact_type:'customer',email:'varejo.demo@example.com',phone:'(11) 90000-0003'}
  ]);
  await insertDemo('cost_centers',[{company_id:demoCompanyId,name:'Comercial',code:'DEMO-CC01'},{company_id:demoCompanyId,name:'Administrativo',code:'DEMO-CC02'},{company_id:demoCompanyId,name:'Operações',code:'DEMO-CC03'}]);
  const txRows=[
   {description:'DEMO • Venda de produtos recebida',direction:'income',amount:12800,due_date:now,status:'paid',paid_at:now,category_id:cat('Vendas de produtos'),bank_account_id:bank.id,contact_id:contacts[0].id,branch_id:br.id,document_number:'DEMO:REC:001'},
   {description:'DEMO • Serviço recebido',direction:'income',amount:3450,due_date:now,status:'paid',paid_at:now,category_id:cat('Serviços'),bank_account_id:bank.id,contact_id:contacts[2].id,branch_id:br.id,document_number:'DEMO:REC:002'},
   {description:'DEMO • Compra de matéria-prima',direction:'expense',amount:4250,due_date:now,status:'paid',paid_at:now,category_id:cat('Fornecedores e matéria-prima'),bank_account_id:bank.id,contact_id:contacts[1].id,branch_id:br.id,document_number:'DEMO:DES:001'},
   {description:'DEMO • Aluguel mensal',direction:'expense',amount:2200,due_date:now,status:'paid',paid_at:now,category_id:cat('Aluguel e estrutura'),bank_account_id:bank.id,branch_id:br.id,document_number:'DEMO:DES:002'},
   {description:'DEMO • Pedido a receber',direction:'income',amount:5800,due_date:now,status:'open',category_id:cat('Vendas de produtos'),contact_id:contacts[0].id,branch_id:br.id,document_number:'DEMO:ABERTO:001'},
   {description:'DEMO • Fornecedor a pagar',direction:'expense',amount:1870,due_date:now,status:'open',category_id:cat('Fornecedores e matéria-prima'),contact_id:contacts[1].id,branch_id:br.id,document_number:'DEMO:ABERTO:002'},
   {description:'DEMO • Investimento em equipamento',direction:'expense',amount:3900,due_date:now,status:'open',category_id:cat('Equipamentos'),branch_id:br.id,document_number:'DEMO:ABERTO:003'},
   {description:'DEMO • Venda do mês anterior',direction:'income',amount:11200,due_date:pm+'-12',status:'paid',paid_at:pm+'-12',category_id:cat('Vendas de produtos'),bank_account_id:bank.id,contact_id:contacts[0].id,branch_id:br.id,document_number:'DEMO:HIST:001'},
   {description:'DEMO • Despesas do mês anterior',direction:'expense',amount:5100,due_date:pm+'-18',status:'paid',paid_at:pm+'-18',category_id:cat('Fornecedores e matéria-prima'),bank_account_id:bank.id,contact_id:contacts[1].id,branch_id:br.id,document_number:'DEMO:HIST:002'}
  ].map(x=>({company_id:demoCompanyId,issue_date:now,notes:'Registro fictício criado pelo assistente de demonstração FINCRO PRO.',...x}));
  await insertDemo('financial_transactions',txRows);
  await insertDemo('budgets',[{company_id:demoCompanyId,period_month:m+'-01',category_id:cat('Fornecedores e matéria-prima'),planned_amount:6000},{company_id:demoCompanyId,period_month:m+'-01',category_id:cat('Aluguel e estrutura'),planned_amount:2500}]);
  const staff=await insertDemo('employees',[
   {company_id:demoCompanyId,full_name:'Ana Silva (FICTÍCIA)',job_title:'Assistente administrativa',branch_id:br.id,admission_date:pm+'-03',base_salary:2800,employment_status:'active'},
   {company_id:demoCompanyId,full_name:'Bruno Santos (FICTÍCIO)',job_title:'Analista comercial',branch_id:br.id,admission_date:pm+'-10',base_salary:3200,employment_status:'active'},
   {company_id:demoCompanyId,full_name:'Carla Souza (FICTÍCIA)',job_title:'Auxiliar operacional',branch_id:br.id,admission_date:pm+'-15',base_salary:2100,employment_status:'active'}
  ]);
  const [run]=await insertDemo('payroll_runs',[{company_id:demoCompanyId,competence:m+'-01',status:'draft',gross_total:8100,deductions_total:650,employer_charges_total:1620,net_total:7450}]);
  await insertDemo('payroll_items',staff.map((e,i)=>{const gross=[2800,3200,2100][i],ded=[220,250,180][i],charges=[560,640,420][i];return {company_id:demoCompanyId,payroll_run_id:run.id,employee_id:e.id,gross_salary:gross,deductions:ded,employer_charges:charges,net_salary:gross-ded,details:{calculation:'DADOS FICTÍCIOS PARA TESTE — revisar antes de qualquer uso real.'}}}));
  const prods=await insertDemo('inventory_products',[
   {company_id:demoCompanyId,sku:'DEMO-TEC-001',name:'Tecido algodão (fictício)',unit:'MT',cost_price:18.5,sale_price:29.9,min_stock:80,is_active:true},
   {company_id:demoCompanyId,sku:'DEMO-LIN-002',name:'Linha poliéster (fictícia)',unit:'UN',cost_price:4.2,sale_price:7.5,min_stock:30,is_active:true},
   {company_id:demoCompanyId,sku:'DEMO-BOT-003',name:'Botões (fictícios)',unit:'UN',cost_price:0.35,sale_price:0.8,min_stock:100,is_active:true}
  ]);
  await insertDemo('inventory_movements',[
   {company_id:demoCompanyId,product_id:prods[0].id,movement_type:'in',quantity:250,unit_cost:18.5,movement_date:now,source:'DEMO • Compra fictícia',notes:'Estoque inicial demonstrativo'},
   {company_id:demoCompanyId,product_id:prods[0].id,movement_type:'out',quantity:45,unit_cost:18.5,movement_date:now,source:'DEMO • Consumo fictício'},
   {company_id:demoCompanyId,product_id:prods[1].id,movement_type:'in',quantity:24,unit_cost:4.2,movement_date:now,source:'DEMO • Compra fictícia'},
   {company_id:demoCompanyId,product_id:prods[2].id,movement_type:'in',quantity:80,unit_cost:0.35,movement_date:now,source:'DEMO • Compra fictícia'}
  ]);
  await insertDemo('recurring_rules',[{company_id:demoCompanyId,description:'DEMO • Assinatura mensal de software',direction:'expense',amount:149.9,frequency:'monthly',next_due_date:now,category_id:cat('Aluguel e estrutura')}]);
  await insertDemo('tax_obligations',[
   {company_id:demoCompanyId,tax_name:'DAS — exemplo fictício',competence:m+'-01',due_date:now,amount:980.5,notes:'Valor ilustrativo, não calculado para recolhimento.',status:'open'},
   {company_id:demoCompanyId,tax_name:'Taxa municipal — exemplo fictício (vencida)',competence:pm+'-01',due_date:pm+'-10',amount:220,notes:'Obrigação fictícia vencida para testar alertas.',status:'open'}
  ]);
  const accounts=await insertDemo('chart_of_accounts',[
   {company_id:demoCompanyId,code:'1.1.01',name:'Caixa e bancos',account_type:'asset'},
   {company_id:demoCompanyId,code:'2.1.01',name:'Fornecedores',account_type:'liability'},
   {company_id:demoCompanyId,code:'2.3.01',name:'Capital social',account_type:'equity'},
   {company_id:demoCompanyId,code:'3.1.01',name:'Receita de vendas',account_type:'revenue'},
   {company_id:demoCompanyId,code:'4.1.01',name:'Despesas operacionais',account_type:'expense'}
  ]);
  const debit=accounts.find(a=>a.code==='1.1.01'),credit=accounts.find(a=>a.code==='2.3.01');
  if(debit&&credit){const {error}=await sb.rpc('fincro_post_journal_entry',{p_company_id:demoCompanyId,p_entry_date:now,p_description:'DEMO • Integralização de capital fictícia',p_lines:[{account_id:debit.id,debit:10000,credit:0},{account_id:credit.id,debit:0,credit:10000}]});if(error)throw new Error('Lançamento contábil demonstrativo: '+error.message)}
  if(!companies.some(c=>c.id===co.id))companies.push(co);$('companySelect').innerHTML=companies.map(c=>`<option value="${c.id}">${esc(c.trade_name||c.legal_name)}</option>`).join('');companyId=demoCompanyId;$('companySelect').value=companyId;await refreshAll();go('dashboard');alert('Ambiente demonstrativo criado! Foram incluídos exemplos de lançamentos, cadastros, orçamento, folha em rascunho, estoque, tributos, recorrência e contabilidade. Todos os registros estão identificados como fictícios. Para testar o OFX, use o botão “Baixar OFX de exemplo” na área Importar OFX.');
 }catch(e){alert('A demonstração foi iniciada, mas ocorreu uma falha: '+e.message+'\n\nA empresa demonstrativa pode ter sido criada parcialmente. Selecione-a e use “Limpar demonstração” antes de tentar novamente.');if(demoCompanyId){const {data}=await sb.from('companies').select('*').eq('id',demoCompanyId).maybeSingle();if(data){if(!companies.some(c=>c.id===data.id))companies.push(data);$('companySelect').innerHTML=companies.map(c=>`<option value="${c.id}">${esc(c.trade_name||c.legal_name)}</option>`).join('');companyId=demoCompanyId;$('companySelect').value=companyId;await refreshAll()}}}finally{if(demoBtn){demoBtn.disabled=false;demoBtn.textContent='🧪 Dados de teste'}}
}
async function clearDemoEnvironment(){if(!isDemoCompany())return;const label=DEMO_COMPANY_NAME;if(!confirm('Isso apagará SOMENTE os dados da empresa demonstrativa. Sua empresa real não será alterada. Deseja continuar?'))return;const typed=prompt('Para confirmar, digite exatamente: '+label);if(typed!==label){alert('Confirmação não corresponde. Nada foi apagado.');return}const {data,error}=await sb.rpc('fincro_reset_company_data',{p_company_id:companyId,p_confirmation:typed});if(error){alert('Não foi possível limpar a demonstração: '+error.message);return}await refreshAll();alert('Ambiente de demonstração limpo. A empresa demonstrativa foi preservada e pode receber novos dados de teste. Registros removidos: '+(data?.deleted_rows??'—'));}
function downloadDemoOFX(){if(!isDemoCompany()){alert('Selecione primeiro a empresa demonstrativa.');return}const d=today().replaceAll('-',''),mny=(v)=>Number(v).toFixed(2),ofx=`OFXHEADER:100\nDATA:OFXSGML\nVERSION:102\nSECURITY:NONE\nENCODING:USASCII\nCHARSET:1252\nCOMPRESSION:NONE\nOLDFILEUID:NONE\nNEWFILEUID:NONE\n\n<OFX><BANKMSGSRSV1><STMTTRNRS><STMTRS><CURDEF>BRL<BANKACCTFROM><BANKID>999<ACCTID>DEMO123<ACCTTYPE>CHECKING</BANKACCTFROM><BANKTRANLIST><DTSTART>${d}<DTEND>${d}<STMTTRN><TRNTYPE>CREDIT<DTPOSTED>${d}<TRNAMT>${mny(12800)}<FITID>DEMO-OFX-001<NAME>VENDA DEMONSTRATIVA 001</STMTTRN><STMTTRN><TRNTYPE>DEBIT<DTPOSTED>${d}<TRNAMT>-${mny(4250)}<FITID>DEMO-OFX-002<NAME>COMPRA INSUMOS DEMONSTRATIVA</STMTTRN><STMTTRN><TRNTYPE>CREDIT<DTPOSTED>${d}<TRNAMT>${mny(3450)}<FITID>DEMO-OFX-003<NAME>SERVICO DEMONSTRATIVO</STMTTRN></BANKTRANLIST><LEDGERBAL><BALAMT>22000<DTASOF>${d}</LEDGERBAL></STMTRS></STMTTRNRS></BANKMSGSRSV1></OFX>`;const a=document.createElement('a'),u=URL.createObjectURL(new Blob([ofx],{type:'application/x-ofx'}));a.href=u;a.download='FINCRO-DEMO-EXTRATO.ofx';a.click();URL.revokeObjectURL(u)}

init();if('serviceWorker'in navigator)navigator.serviceWorker.register('./sw.js').catch(()=>{});


// Módulos de pessoal, folha, estoque e obrigações tributárias.
const employeeStatusLabel=s=>({active:'Ativo',leave:'Afastado',terminated:'Desligado'}[s]||s);
function renderEmployees(){if(!$('employeeRows'))return;const term=($('employeeSearch')?.value||'').toLowerCase(),st=$('employeeStatus')?.value||'';const arr=employees.filter(e=>(!term||e.full_name.toLowerCase().includes(term)||String(e.job_title||'').toLowerCase().includes(term))&&(!st||e.employment_status===st));$('employeeRows').innerHTML=arr.map(e=>`<tr><td>${esc(e.full_name)}</td><td>${esc(e.job_title||'—')}</td><td>${fmt(e.admission_date)}</td><td>${money(e.base_salary)}</td><td><span class="tag">${employeeStatusLabel(e.employment_status)}</span></td><td><button class="btn" onclick="editEmployee('${e.id}')">Editar</button> <button class="btn danger" onclick="deleteCompanyRecord('employees','${e.id}','funcionário')">Excluir</button></td></tr>`).join('')||'<tr><td colspan="6" class="empty">Nenhum funcionário cadastrado.</td></tr>'}
function addEmployee(){employeeForm()}
function editEmployee(id){const e=employees.find(x=>x.id===id);if(e)employeeForm(e)}
function employeeForm(e=null){modal(e?'Editar funcionário':'Novo funcionário',field('full_name','Nome completo','text',true,null,true)+field('tax_id','CPF','text',false)+field('job_title','Cargo','text',false)+field('branch_id','Filial','select',false,[{value:'',label:'Sem filial'},...branches.map(b=>({value:b.id,label:b.name}))])+field('admission_date','Data de admissão','date',false)+field('termination_date','Data de desligamento','date',false)+field('base_salary','Salário base (R$)','number',true)+field('employment_status','Situação','select',true,[{value:'active',label:'Ativo'},{value:'leave',label:'Afastado'},{value:'terminated',label:'Desligado'}]),async f=>{const payload={company_id:companyId,full_name:f.get('full_name').trim(),tax_id:f.get('tax_id')||null,job_title:f.get('job_title')||null,branch_id:f.get('branch_id')||null,admission_date:f.get('admission_date')||null,termination_date:f.get('termination_date')||null,base_salary:Number(f.get('base_salary')),employment_status:f.get('employment_status')};if(payload.base_salary<0)throw Error('Salário não pode ser negativo.');const res=e?await sb.from('employees').update(payload).eq('id',e.id).eq('company_id',companyId):await sb.from('employees').insert(payload);if(res.error)throw res.error});if(e)setTimeout(()=>{const f=$('modalForm');for(const [k,v] of Object.entries(e)){const el=f.elements.namedItem(k);if(el&&v!=null)el.value=String(v)}},0)}
function payrollStatus(s){return ({draft:'Rascunho',approved:'Aprovada',paid:'Paga'})[s]||s}
function renderPayroll(){if(!$('payrollRows'))return;const gross=payrollRuns.reduce((a,x)=>a+Number(x.gross_total||0),0),ded=payrollRuns.reduce((a,x)=>a+Number(x.deductions_total||0),0),net=payrollRuns.reduce((a,x)=>a+Number(x.net_total||0),0);$('payrollCount').textContent=payrollRuns.length;$('payrollGross').textContent=money(gross);$('payrollDeductions').textContent=money(ded);$('payrollNet').textContent=money(net);$('payrollRows').innerHTML=payrollRuns.map(r=>`<tr><td>${fmt(r.competence)}</td><td><span class="tag">${payrollStatus(r.status)}</span></td><td>${money(r.gross_total)}</td><td>${money(r.deductions_total)}</td><td>${money(r.employer_charges_total)}</td><td>${money(r.net_total)}</td><td>${r.status==='draft'?`<button class="btn" onclick="changePayrollStatus('${r.id}','approved')">Aprovar</button>`:''} ${r.status==='approved'?`<button class="btn" onclick="changePayrollStatus('${r.id}','paid')">Pagar e lançar</button>`:''} <button class="btn" onclick="viewPayroll('${r.id}')">Detalhes</button> ${r.status==='draft'?`<button class="btn" onclick="reviewPayroll('${r.id}')">Revisar itens</button>`:''} <button class="btn" onclick="printPayrollReceipt('${r.id}')">Recibos</button></td></tr>`).join('')||'<tr><td colspan="7" class="empty">Nenhuma folha gerada.</td></tr>'}
async function createPayroll(){const competence=prompt('Informe a competência da folha (AAAA-MM):',month());if(!competence)return;if(!/^\d{4}-(0[1-9]|1[0-2])$/.test(competence)){alert('Competência inválida. Use AAAA-MM.');return}if(payrollRuns.some(r=>r.competence?.slice(0,7)===competence)){alert('Já existe uma folha para esta competência.');return}const active=employees.filter(e=>e.employment_status==='active');if(!active.length){alert('Cadastre funcionários ativos antes de gerar a folha.');return}const deductions=Number(prompt('Total de descontos da folha (R$). Para detalhar por funcionário, use os detalhes depois da geração.','0')||0);const charges=Number(prompt('Total de encargos patronais estimados (R$). Informe conforme orientação contábil.','0')||0);if(!Number.isFinite(deductions)||deductions<0||!Number.isFinite(charges)||charges<0){alert('Informe valores válidos e não negativos.');return}const gross=active.reduce((a,e)=>a+Number(e.base_salary||0),0);if(deductions>gross){alert('Descontos não podem superar o total bruto.');return}const {data:run,error}=await sb.from('payroll_runs').insert({company_id:companyId,competence:competence+'-01',status:'draft',gross_total:gross,deductions_total:deductions,employer_charges_total:charges,net_total:gross-deductions}).select().single();if(error){alert(error.message);return}let usedDed=0,usedCharges=0;const items=active.map((e,index)=>{const weight=gross>0?Number(e.base_salary||0)/gross:1/active.length;const share=index===active.length-1?deductions-usedDed:Math.round(deductions*weight*100)/100;const charge=index===active.length-1?charges-usedCharges:Math.round(charges*weight*100)/100;usedDed+=share;usedCharges+=charge;const base=Number(e.base_salary||0);return {company_id:companyId,payroll_run_id:run.id,employee_id:e.id,gross_salary:base,deductions:share,employer_charges:charge,net_salary:Math.round((base-share)*100)/100,details:{calculation:'salário base; descontos e encargos rateados proporcionalmente ao salário; validar com a contabilidade'}}});const result=await sb.from('payroll_items').insert(items);if(result.error){await sb.from('payroll_runs').delete().eq('id',run.id).eq('company_id',companyId);alert('Falha ao gravar itens da folha; cabeçalho revertido: '+result.error.message);return}await refreshAll();alert('Folha criada como rascunho. Distribua os descontos e encargos por funcionário antes de aprovar.')}
async function payrollExpenseExists(ref){const {data,error}=await sb.from('financial_transactions').select('id,amount').eq('company_id',companyId).eq('document_number',ref).maybeSingle();if(error)throw error;return data}
async function createExpenseOnce({ref,description,amount,date,notes}){const existing=await payrollExpenseExists(ref);if(existing)return existing;if(Number(amount)<=0)return null;const payload={company_id:companyId,direction:'expense',description,document_number:ref,amount:Number(amount),issue_date:date,due_date:date,paid_at:date,status:'paid',notes};const {data,error}=await sb.from('financial_transactions').insert(payload).select('id,amount').single();if(error){if(error.code==='23505'){const again=await payrollExpenseExists(ref);if(again)return again}throw error}return data}
async function changePayrollStatus(id,status){const r=payrollRuns.find(x=>x.id===id);if(!r)return;if(status==='approved'){const items=payrollItems.filter(x=>x.payroll_run_id===id);if(!items.length){alert('A folha não possui funcionários.');return}if(items.some(x=>Number(x.gross_salary)<0||Number(x.deductions)<0||Number(x.employer_charges)<0||Number(x.net_salary)<0)){alert('Revise os itens: valores negativos não podem ser aprovados.');return}const gross=items.reduce((a,x)=>a+Number(x.gross_salary||0),0),ded=items.reduce((a,x)=>a+Number(x.deductions||0),0),charges=items.reduce((a,x)=>a+Number(x.employer_charges||0),0),net=items.reduce((a,x)=>a+Number(x.net_salary||0),0);const upd=await sb.from('payroll_runs').update({gross_total:gross,deductions_total:ded,employer_charges_total:charges,net_total:net}).eq('id',id).eq('company_id',companyId);if(upd.error){alert(upd.error.message);return}}if(status==='paid'){if(!confirm('Confirma que o pagamento líquido da folha foi realizado? Será criado um lançamento de despesa liquidada no financeiro. Encargos patronais não são incluídos nesse pagamento.'))return;try{await createExpenseOnce({ref:'FINCRO:PAYROLL:'+id,description:'Pagamento líquido da folha - '+r.competence.slice(0,7),amount:r.net_total,date:today(),notes:'Gerado automaticamente pela folha FINCRO PRO. Valor líquido; encargos patronais não incluídos.'})}catch(e){alert('Não foi possível integrar a folha ao financeiro: '+e.message);return}}const {error}=await sb.from('payroll_runs').update({status}).eq('id',id).eq('company_id',companyId);if(error){alert('O lançamento financeiro pode já ter sido criado. Atualize e tente novamente: '+error.message);return}await refreshAll()}
function editPayrollItem(id){const item=payrollItems.find(x=>x.id===id),run=item&&payrollRuns.find(x=>x.id===item.payroll_run_id);if(!item||!run||run.status!=='draft')return;const employee=employees.find(x=>x.id===item.employee_id);modal('Revisar folha — '+(employee?.full_name||'Funcionário'),field('gross_salary','Salário bruto (R$)','number')+field('deductions','Descontos (R$)','number')+field('employer_charges','Encargos patronais (R$)','number'),async f=>{const gross=Number(f.get('gross_salary')),ded=Number(f.get('deductions')),charges=Number(f.get('employer_charges'));if([gross,ded,charges].some(x=>!Number.isFinite(x)||x<0)||ded>gross)throw Error('Valores inválidos. Descontos não podem superar o bruto.');const {error}=await sb.from('payroll_items').update({gross_salary:gross,deductions:ded,employer_charges:charges,net_salary:Math.round((gross-ded)*100)/100}).eq('id',id).eq('company_id',companyId);if(error)throw error;const all=payrollItems.filter(x=>x.payroll_run_id===run.id),sum=(key)=>all.reduce((a,x)=>a+Number(x.id===id?({gross_salary:gross,deductions:ded,employer_charges:charges,net_salary:gross-ded}[key]):x[key]||0),0);const upd=await sb.from('payroll_runs').update({gross_total:sum('gross_salary'),deductions_total:sum('deductions'),employer_charges_total:sum('employer_charges'),net_total:sum('net_salary')}).eq('id',run.id).eq('company_id',companyId);if(upd.error)throw upd.error});setTimeout(()=>{const f=$('modalForm');f.elements.namedItem('gross_salary').value=item.gross_salary;f.elements.namedItem('deductions').value=item.deductions;f.elements.namedItem('employer_charges').value=item.employer_charges},0)}
function viewPayroll(id){const r=payrollRuns.find(x=>x.id===id);if(!r)return;const items=payrollItems.filter(x=>x.payroll_run_id===id);const rows=items.map(i=>{const e=employees.find(x=>x.id===i.employee_id);return `${e?.full_name||'Funcionário'}: bruto ${money(i.gross_salary)} · descontos ${money(i.deductions)} · encargos ${money(i.employer_charges)} · líquido ${money(i.net_salary)}`}).join('\n');alert(`Folha ${fmt(r.competence)} — ${payrollStatus(r.status)}\n${rows||'Sem itens'}`)}
function reviewPayroll(id){const run=payrollRuns.find(x=>x.id===id);if(!run)return;const items=payrollItems.filter(x=>x.payroll_run_id===id);const html=items.map(i=>{const e=employees.find(x=>x.id===i.employee_id);return `<tr><td>${esc(e?.full_name||'Funcionário')}</td><td>${money(i.gross_salary)}</td><td>${money(i.deductions)}</td><td>${money(i.employer_charges)}</td><td>${money(i.net_salary)}</td><td><button class=\"btn\" onclick=\"editPayrollItem('`+i.id+`')\">Editar</button></td></tr>`}).join('');modal('Revisar itens da folha',`<div class=\"span2 tablewrap\"><table><thead><tr><th>Funcionário</th><th>Bruto</th><th>Descontos</th><th>Encargos</th><th>Líquido</th><th>Ação</th></tr></thead><tbody>${html}</tbody></table></div>`,async()=>{});$('modalForm').querySelector('.modalfoot').innerHTML='<button type=\"button\" class=\"btn\" onclick=\"closeModal()\">Fechar</button>'}
function printPayrollReceipt(id){const run=payrollRuns.find(x=>x.id===id);if(!run)return;const rows=payrollItems.filter(x=>x.payroll_run_id===id);if(!rows.length){alert('Esta folha não possui itens.');return}const company=companies.find(c=>c.id===companyId)||{},title=esc(company.trade_name||company.legal_name||'Empresa'),w=window.open('','_blank');if(!w){alert('Permita pop-ups para imprimir os recibos.');return}const html=rows.map(i=>{const e=employees.find(x=>x.id===i.employee_id)||{};return `<article class="receipt"><h2>RECIBO DE PAGAMENTO — ${esc(run.competence.slice(0,7))}</h2><h3>${title}</h3><p><b>Funcionário:</b> ${esc(e.full_name||'—')} &nbsp; <b>CPF:</b> ${esc(e.tax_id||'—')}</p><p><b>Cargo:</b> ${esc(e.job_title||'—')} &nbsp; <b>Admissão:</b> ${fmt(e.admission_date)}</p><table><tr><th>Descrição</th><th>Proventos</th><th>Descontos</th></tr><tr><td>Remuneração bruta</td><td>${money(i.gross_salary)}</td><td>—</td></tr><tr><td>Descontos informados</td><td>—</td><td>${money(i.deductions)}</td></tr></table><h3>Valor líquido: ${money(i.net_salary)}</h3><p>Encargos patronais informados (não descontados do funcionário): ${money(i.employer_charges)}</p><p>Status da folha: ${payrollStatus(run.status)}</p><p>Declaro o recebimento do valor líquido acima.</p><p class="sign">____________________________________<br>Assinatura do funcionário</p><small>Documento gerencial emitido pelo FINCRO PRO. Confira a folha oficial e os comprovantes legais com a contabilidade.</small></article>`}).join('');w.document.write(`<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><title>Recibos de folha</title><style>body{font:14px Arial;color:#111;margin:20px}.receipt{max-width:800px;margin:0 auto 24px;padding:24px;border:1px solid #bbb;page-break-after:always}.receipt h2{text-align:center}.receipt table{width:100%;border-collapse:collapse;margin:20px 0}.receipt th,.receipt td{border:1px solid #888;padding:9px;text-align:left}.sign{margin-top:42px}small{color:#555}@media print{.receipt{border:0;margin:0 auto}}</style></head><body>${html}<script>window.onload=()=>window.print()<\/script></body></html>`);w.document.close()}
function stockBalance(id,warehouseId=null){return stockMovements.filter(m=>m.product_id===id&&(!warehouseId||m.warehouse_id===warehouseId)).reduce((s,m)=>s+(m.movement_type==='out'?-1:1)*Number(m.quantity||0),0)}
function renderInventory(){if(!$('productRows'))return;
 if(!warehouses.length){$('stockWarehouseSelect').innerHTML='<option value="">Nenhum estoque cadastrado</option>';$('stockWarehouseRows').innerHTML='<tr><td colspan="5" class="empty">Cadastre um estoque para começar.</td></tr>';return}
 if(!selectedWarehouseId||!warehouses.some(w=>w.id===selectedWarehouseId))selectedWarehouseId=(warehouses.find(w=>w.is_default)||warehouses[0]).id;
 $('stockWarehouseSelect').innerHTML=warehouses.filter(w=>w.is_active!==false).map(w=>'<option value="'+w.id+'">'+esc(w.name)+(w.is_default?' (Principal)':'')+'</option>').join('');
 $('stockWarehouseSelect').value=selectedWarehouseId;
 $('stockWarehouseRows').innerHTML=warehouses.map(w=>'<tr><td>'+esc(w.code||'—')+'</td><td>'+esc(w.name)+'</td><td>'+esc(w.address||'—')+'</td><td>'+(w.is_active?'Ativo':'Inativo')+'</td><td><button class="btn" onclick="editWarehouse(\''+w.id+'\')">Editar</button>'+(w.is_default?'':' <button class="btn danger" onclick="deactivateWarehouse(\''+w.id+'\')">Desativar</button> <button class="btn danger" onclick="deleteWarehouse(\''+w.id+'\')">Excluir</button>')+'</td></tr>').join('');
 const active=products.filter(p=>p.is_active!==false),low=active.filter(p=>stockBalance(p.id,selectedWarehouseId)<Number(p.min_stock||0));
 $('stockProducts').textContent=active.length;$('stockLow').textContent=low.length;
 $('stockValue').textContent=money(active.reduce((s,p)=>s+stockBalance(p.id,selectedWarehouseId)*Number(p.cost_price||0),0));
 const productSearch=String($('inventoryProductSearch')?.value||'').trim().toLocaleLowerCase('pt-BR');
 const matches=p=>[p.sku,p.name,p.variant_color,p.variant_size,p.unit].some(v=>String(v||'').toLocaleLowerCase('pt-BR').includes(productSearch));
 const parents=active.filter(p=>!p.parent_product_id),childrenByParent=new Map(),rendered=new Set(),htmlRows=[];
 active.filter(p=>p.parent_product_id).forEach(p=>{if(!childrenByParent.has(p.parent_product_id))childrenByParent.set(p.parent_product_id,[]);childrenByParent.get(p.parent_product_id).push(p)});
 const productRow=(p,child=false)=>'<tr'+(child?' class="variantChildRow" data-parent="'+p.parent_product_id+'" style="display:none;background:rgba(128,128,128,.07)"':'')+'><td><input type="checkbox" class="productBulkCheck" value="'+p.id+'"></td><td>'+esc(p.sku||'—')+'</td><td>'+(child?'<span style="padding-left:18px;color:var(--muted)">↳ '+esc(p.variant_color||'')+' / '+esc(p.variant_size||'')+'</span>':esc(p.name))+'</td><td>'+esc(p.unit)+'</td><td>'+stockBalance(p.id,selectedWarehouseId).toLocaleString('pt-BR')+'</td><td>'+Number(p.min_stock||0).toLocaleString('pt-BR')+'</td><td>'+money(p.cost_price)+'</td><td><button class="btn" data-id="'+p.id+'" onclick="addStockMovement(this.dataset.id)">Movimentar</button> <button class="btn" data-id="'+p.id+'" onclick="editProduct(this.dataset.id)">Editar</button> <button class="btn danger" data-id="'+p.id+'" onclick="deleteCompanyRecord(\'inventory_products\',this.dataset.id,\'produto\')">Excluir</button></td></tr>';
 parents.forEach(parent=>{const children=childrenByParent.get(parent.id)||[];const parentMatch=!productSearch||matches(parent);if(productSearch&&!parentMatch&&!children.some(matches))return;htmlRows.push(productRow(parent));rendered.add(parent.id);if(children.length)htmlRows.push('<tr class="variantGroupToggle"><td colspan="8" style="padding:6px 12px 6px 42px"><button type="button" class="btn" data-parent="'+parent.id+'" onclick="toggleProductVariants(this.dataset.parent)">＋ Ver grades e variações ('+children.length+')</button></td></tr>');children.forEach(child=>{if(productSearch&&!matches(child))return;htmlRows.push(productRow(child,true));rendered.add(child.id)})});
 active.filter(p=>p.parent_product_id&&!rendered.has(p.id)&&!active.some(x=>x.id===p.parent_product_id)).forEach(p=>{if(!productSearch||matches(p))htmlRows.push(productRow(p))});
 $('productRows').innerHTML=htmlRows.join('')||'<tr><td colspan="8" class="empty">'+(productSearch?'Nenhum produto corresponde à pesquisa.':'Nenhum produto cadastrado.')+'</td></tr>';
 const start=$('stockStart')?.value||'',end=$('stockEnd')?.value||'';
 const filteredMovements=stockMovements.filter(m=>m.warehouse_id===selectedWarehouseId&&(!start||m.movement_date>=start)&&(!end||m.movement_date<=end));
 $('stockMovementRows').innerHTML=filteredMovements.slice().sort((a,b)=>b.movement_date.localeCompare(a.movement_date)).slice(0,300).map(m=>'<tr><td>'+fmt(m.movement_date)+'</td><td>'+esc(products.find(p=>p.id===m.product_id)?.name||'Produto')+'</td><td>'+({in:'Entrada',out:'Saída',adjustment:'Ajuste +'}[m.movement_type])+'</td><td>'+Number(m.quantity).toLocaleString('pt-BR')+'</td><td>'+money(m.unit_cost)+'</td><td>'+esc(m.source||'—')+'</td></tr>').join('')||'<tr><td colspan="6" class="empty">Nenhuma movimentação registrada.</td></tr>';
}
function toggleProductVariants(parentId){
 const rows=[...document.querySelectorAll('.variantChildRow[data-parent="'+parentId+'"]')];
 const show=rows.some(row=>row.style.display==='none');
 rows.forEach(row=>row.style.display=show?'table-row':'none');
 const button=[...document.querySelectorAll('.variantGroupToggle button')].find(b=>b.dataset.parent===parentId);
 if(button)button.textContent=(show?'− Ocultar':'＋ Ver')+' grades e variações ('+rows.length+')';
}
function toggleAllProducts(checked){document.querySelectorAll('.productBulkCheck').forEach(el=>el.checked=checked)}
async function deleteSelectedProducts(){
 const ids=[...document.querySelectorAll('.productBulkCheck:checked')].map(el=>el.value);
 if(!ids.length){alert('Marque pelo menos um produto para excluir.');return}
 const selected=products.filter(p=>ids.includes(p.id));
 if(!confirm('Excluir '+selected.length+' produto(s) selecionado(s)? Produtos com movimentações ou variações vinculadas serão preservados. Esta ação não poderá ser desfeita.'))return;
 const ordered=selected.slice().sort((a,b)=>Number(!!b.parent_product_id)-Number(!!a.parent_product_id));
 let deleted=0;const blocked=[];
 for(const p of ordered){
  const {count,error:checkError}=await sb.from('inventory_movements').select('id',{count:'exact',head:true}).eq('company_id',companyId).eq('product_id',p.id);
  if(checkError){blocked.push(p.name+': falha ao verificar movimentações');continue}
  if((count||0)>0){blocked.push(p.name+': possui movimentações');continue}
  const {error}=await sb.from('inventory_products').delete().eq('id',p.id).eq('company_id',companyId);
  if(error){blocked.push(p.name+': '+error.message);continue}
  deleted++;
 }
 await refreshAll();
 alert('Excluídos: '+deleted+'.\\nPreservados: '+blocked.length+(blocked.length?'\\n\\n'+blocked.slice(0,8).join('\\n'):''));
}
function changeStockWarehouse(id){selectedWarehouseId=id;renderInventory()}
function warehouseForm(w=null){modal(w?'Editar estoque':'Novo estoque',field('code','Código/identificação','text',false)+field('name','Nome do estoque','text',true,null,true)+field('address','Endereço/localização','text',false,null,true)+field('responsible_name','Responsável','text',false)+field('description','Observações','text',false,null,true),async f=>{const data={company_id:companyId,code:f.get('code')?.trim().toUpperCase()||null,name:f.get('name').trim(),address:f.get('address')?.trim()||null,responsible_name:f.get('responsible_name')?.trim()||null,description:f.get('description')?.trim()||null};if(!data.name)throw Error('Informe o nome do estoque.');const result=w?await sb.from('inventory_warehouses').update(data).eq('id',w.id).eq('company_id',companyId):await sb.from('inventory_warehouses').insert(data);if(result.error)throw result.error;warehouses=await q('inventory_warehouses','*','name');if(!w){const created=warehouses.find(x=>x.name===data.name);if(created)selectedWarehouseId=created.id}renderInventory()});if(w)setTimeout(()=>{for(const [k,v] of Object.entries(w)){const el=$('modalForm')?.elements.namedItem(k);if(el&&v!=null)el.value=String(v)}},0)}
function addWarehouse(){warehouseForm()}
function editWarehouse(id){const w=warehouses.find(x=>x.id===id);if(w)warehouseForm(w)}
async function deactivateWarehouse(id){const w=warehouses.find(x=>x.id===id);if(!w||w.is_default)return;if(stockMovements.some(m=>m.warehouse_id===id)){alert('Este estoque possui movimentações. Transfira os saldos antes de desativá-lo.');return}if(!confirm('Desativar o estoque '+w.name+'?'))return;const {error}=await sb.from('inventory_warehouses').update({is_active:false}).eq('id',id).eq('company_id',companyId);if(error){alert(error.message);return}warehouses=await q('inventory_warehouses','*','name');if(selectedWarehouseId===id)selectedWarehouseId=(warehouses.find(x=>x.is_default)||warehouses.find(x=>x.is_active!==false))?.id||null;renderInventory()}
async function deleteWarehouse(id){const w=warehouses.find(x=>x.id===id);if(!w)return;if(w.is_default){alert('O Estoque principal não pode ser excluído.');return}const {count,error:checkError}=await sb.from('inventory_movements').select('id',{count:'exact',head:true}).eq('company_id',companyId).eq('warehouse_id',id);if(checkError){alert('Não foi possível verificar as movimentações: '+checkError.message);return}if((count||0)>0){alert('Este estoque possui '+count+' movimentação(ões) vinculada(s). Para preservar o histórico, não é possível excluí-lo. Você pode desativá-lo.');return}if(!confirm('Excluir permanentemente o estoque '+w.name+'? Esta ação não poderá ser desfeita.'))return;const {error}=await sb.from('inventory_warehouses').delete().eq('id',id).eq('company_id',companyId);if(error){alert('Não foi possível excluir: '+error.message);return}warehouses=await q('inventory_warehouses','*','name');if(selectedWarehouseId===id)selectedWarehouseId=(warehouses.find(x=>x.is_default)||warehouses[0])?.id||null;renderInventory();alert('Estoque excluído com sucesso.')}

function productForm(p=null){
 const decimal=(v,optional=false)=>{const raw=String(v??'').trim().replace(/\\s/g,'').replace(',','.');if(raw==='')return optional?null:0;const n=Number(raw);if(!Number.isFinite(n))throw Error('Informe um valor numérico válido. Use vírgula ou ponto como separador decimal.');return n};
 const isParent=!p||!p.parent_product_id;
 const children=p?products.filter(x=>x.parent_product_id===p.id):[];
 const currentColors=[...new Set(children.map(x=>x.variant_color).filter(Boolean))].join(', ');
 const currentSizes=[...new Set(children.map(x=>x.variant_size).filter(Boolean))].join(', ');
 const gradeFields=isParent?'<div class="notice"><b>Grades e variações</b><br>Informe cores e tamanhos. Abaixo, uma única matriz permite lançar todas as quantidades por combinação.</div>'+field('variant_colors','Cores (separe por vírgula)','text',false)+field('variant_sizes','Tamanhos (separe por vírgula)','text',false)+'<div class="field span2"><label>Quantidade por tamanho e cor</label><div id="variantQuantityGrid" class="tablewrap"><div class="muted">Informe as cores e os tamanhos para montar a grade.</div></div><small>Preencha cada célula com a quantidade inicial. Deixe 0 ou vazio quando não houver saldo.</small></div>':'';
 const quantityField=p?'':field('initial_quantity','Quantidade inicial no estoque selecionado','text',false);
 modal(p?'Editar produto':'Novo produto',field('sku','SKU/código','text',false)+field('name','Nome do produto ou matéria-prima','text',true,null,true)+field('unit','Unidade (UN, KG, MT...)','text',true)+field('cost_price','Custo unitário (R$) — ex.: 7,90','text',true)+field('sale_price','Preço de venda (opcional — deixe vazio para matéria-prima)','text',false)+field('min_stock','Estoque mínimo (opcional) — ex.: 10,5','text',false)+gradeFields+quantityField,async f=>{
 const data={company_id:companyId,sku:f.get('sku')||null,name:f.get('name').trim(),unit:f.get('unit').trim().toUpperCase(),cost_price:decimal(f.get('cost_price')),sale_price:decimal(f.get('sale_price'),true),min_stock:decimal(f.get('min_stock'),true)??0,is_active:true};
 const initialQuantity=p?0:decimal(f.get('initial_quantity'),true)||0;
 if([data.cost_price,data.sale_price,data.min_stock,initialQuantity].some(x=>x!==null&&x<0))throw Error('Valores não podem ser negativos.');
 if(initialQuantity>0&&!selectedWarehouseId)throw Error('Selecione um estoque antes de informar a quantidade inicial.');
 if(data.sku){let skuCheck=sb.from('inventory_products').select('id,name').eq('company_id',companyId).eq('sku',data.sku);if(p)skuCheck=skuCheck.neq('id',p.id);const {data:matches,error:skuError}=await skuCheck.limit(1);if(skuError)throw skuError;if(matches?.length)throw Error('O SKU "'+data.sku+'" já está cadastrado no produto "'+matches[0].name+'". Informe outro código.');}
 let productId,createdParent=false;
 if(p){const res=await sb.from('inventory_products').update(data).eq('id',p.id).eq('company_id',companyId);if(res.error)throw res.error;productId=p.id}
 else{
  let existingParent=null;
  if(data.sku){const {data:found,error:findError}=await sb.from('inventory_products').select('id,name,parent_product_id').eq('company_id',companyId).eq('sku',data.sku).limit(1);if(findError)throw findError;existingParent=found?.[0]||null}
  if(existingParent){
   if(existingParent.parent_product_id||String(existingParent.name||'').trim().toLowerCase()!==data.name.toLowerCase())throw Error('O SKU "'+data.sku+'" já pertence ao produto "'+existingParent.name+'". Use outro SKU ou edite o cadastro existente.');
   productId=existingParent.id;
   const {error:updateError}=await sb.from('inventory_products').update(data).eq('id',productId).eq('company_id',companyId);if(updateError)throw updateError;
  }else{
   const res=await sb.from('inventory_products').insert(data).select('id').single();
   if(res.error){if(res.error.code==='23505')throw Error('O SKU "'+data.sku+'" já foi cadastrado. Atualize a tela e edite o produto existente para continuar.');throw res.error}
   productId=res.data.id;createdParent=true;
  }
  if(initialQuantity>0&&createdParent){const {error}=await sb.rpc('fincro_register_inventory_movement',{p_company_id:companyId,p_product_id:productId,p_movement_type:'in',p_quantity:initialQuantity,p_unit_cost:data.cost_price,p_movement_date:today(),p_source:'Saldo inicial do cadastro',p_notes:'Quantidade informada no cadastro do produto.',p_warehouse_id:selectedWarehouseId});if(error)throw Error('Produto cadastrado, mas não foi possível registrar a quantidade inicial: '+error.message)}
 }
 if(isParent){
  const colors=[...new Set(String(f.get('variant_colors')||'').split(',').map(x=>x.trim()).filter(Boolean))];
  const sizes=[...new Set(String(f.get('variant_sizes')||'').split(',').map(x=>x.trim()).filter(Boolean))];
  if((colors.length||sizes.length)&&(!colors.length||!sizes.length))throw Error('Para gerar a grade, informe pelo menos uma cor e um tamanho.');
  if(colors.length*sizes.length>100)throw Error('Máximo de 100 combinações por grade.');
  if(colors.length&&sizes.length){
   const {data:existing,error:readError}=await sb.from('inventory_products').select('id,variant_color,variant_size').eq('company_id',companyId).eq('parent_product_id',productId);
   if(readError)throw readError;
   const byVariant=new Map((existing||[]).map(v=>[String(v.variant_color).toLowerCase()+'|'+String(v.variant_size).toLowerCase(),v]));
   const quantities=new Map();
   for(let ci=0;ci<colors.length;ci++)for(let si=0;si<sizes.length;si++){
    const raw=f.get('variant_qty_'+ci+'_'+si),qty=raw===''||raw==null?0:decimal(raw);
    if(qty<0)throw Error('As quantidades não podem ser negativas.');
    quantities.set(colors[ci].toLowerCase()+'|'+sizes[si].toLowerCase(),{color:colors[ci],size:sizes[si],qty});
   }
   const requested=[...quantities.values()];
   for(const qv of requested)if(!colors.some(x=>x.toLowerCase()===qv.color.toLowerCase())||!sizes.some(x=>x.toLowerCase()===qv.size.toLowerCase()))throw Error('A quantidade informada para '+qv.color+' / '+qv.size+' não corresponde às cores e tamanhos cadastrados.');
   if(requested.some(x=>x.qty>0)&&!selectedWarehouseId)throw Error('Selecione um estoque antes de informar quantidades.');
   const {data:skuRows,error:skuReadError}=await sb.from('inventory_products').select('sku,name').eq('company_id',companyId).not('sku','is',null);
   if(skuReadError)throw skuReadError;
   const usedSkus=new Map((skuRows||[]).map(x=>[String(x.sku).toUpperCase(),x.name]));
   const rows=[];
   for(const color of colors)for(const size of sizes){
    const key=color.toLowerCase()+'|'+size.toLowerCase();
    if(byVariant.has(key))continue;
    const suffix=(color+'-'+size).normalize('NFD').replace(/[\\u0300-\\u036f]/g,'').toUpperCase().replace(/[^A-Z0-9]+/g,'-').replace(/^-|-$/g,'');
    const baseSku=(data.sku?data.sku+'-':'')+suffix;
    let variantSku=baseSku,n=2;
    while(usedSkus.has(variantSku.toUpperCase())){variantSku=baseSku+'-'+n;n++}
    usedSkus.set(variantSku.toUpperCase(),data.name+' — '+color+' / '+size);
    rows.push({company_id:companyId,parent_product_id:productId,sku:variantSku,name:data.name+' — '+color+' / '+size,unit:data.unit,cost_price:data.cost_price,sale_price:data.sale_price,min_stock:0,variant_color:color,variant_size:size,is_active:true});
   }
   if(rows.length){const {data:created,error}=await sb.from('inventory_products').insert(rows).select('id,variant_color,variant_size');if(error)throw error;for(const v of created)byVariant.set(String(v.variant_color).toLowerCase()+'|'+String(v.variant_size).toLowerCase(),v)}
   for(const qv of requested)if(qv.qty>0){
    const variant=byVariant.get(qv.color.toLowerCase()+'|'+qv.size.toLowerCase());
    const {error}=await sb.rpc('fincro_register_inventory_movement',{p_company_id:companyId,p_product_id:variant.id,p_movement_type:'in',p_quantity:qv.qty,p_unit_cost:data.cost_price,p_movement_date:today(),p_source:'Saldo inicial por grade',p_notes:'Quantidade inicial: '+qv.color+' / '+qv.size,p_warehouse_id:selectedWarehouseId});
    if(error)throw Error('Variação '+qv.color+' / '+qv.size+' criada, mas não foi possível registrar a quantidade: '+error.message);
   }
  }
 }
 products=await q('inventory_products','*','name');stockMovements=await q('inventory_movements','*','movement_date');renderInventory();
 });
 if(isParent)setTimeout(()=>{
  const f=$('modalForm'),colorInput=f.elements.namedItem('variant_colors'),sizeInput=f.elements.namedItem('variant_sizes'),grid=$('variantQuantityGrid');
  const renderGrid=()=>{
   const colors=[...new Set(String(colorInput?.value||'').split(',').map(x=>x.trim()).filter(Boolean))],sizes=[...new Set(String(sizeInput?.value||'').split(',').map(x=>x.trim()).filter(Boolean))];
   if(!grid)return;
   if(!colors.length||!sizes.length){grid.innerHTML='<div class="muted">Informe as cores e os tamanhos para montar a grade.</div>';return}
   if(colors.length*sizes.length>100){grid.innerHTML='<div class="notice">Máximo de 100 combinações por grade.</div>';return}
   const previous={};grid.querySelectorAll('input[data-variant-key]').forEach(el=>previous[el.dataset.variantKey]=el.value);
   const rows=sizes.map((size,si)=>'<tr><th>'+esc(size)+'</th>'+colors.map((color,ci)=>{const key=ci+'_'+si;return '<td><input type="number" min="0" step="any" name="variant_qty_'+key+'" data-variant-key="'+key+'" value="'+esc(previous[key]||'')+'" placeholder="0" style="width:76px;min-width:64px"></td>'}).join('')+'</tr>').join('');
   grid.innerHTML='<table><thead><tr><th>Tamanho / Cor</th>'+colors.map(color=>'<th>'+esc(color)+'</th>').join('')+'</tr></thead><tbody>'+rows+'</tbody></table><div class="notice" style="margin-top:10px;display:flex;justify-content:space-between;align-items:center"><b>Quantidade total</b><strong id="variantQuantityTotal">0</strong></div>';
   const updateTotal=()=>{const total=[...grid.querySelectorAll('input[data-variant-key]')].reduce((sum,el)=>sum+(Number(String(el.value||'').replace(',','.'))||0),0);const out=$('variantQuantityTotal');if(out)out.textContent=total.toLocaleString('pt-BR',{maximumFractionDigits:3})+' unidades'};
   grid.querySelectorAll('input[data-variant-key]').forEach(el=>el.addEventListener('input',updateTotal));updateTotal();
  };
  colorInput?.addEventListener('input',renderGrid);sizeInput?.addEventListener('input',renderGrid);renderGrid();
 },0);
 if(p)setTimeout(()=>{const f=$('modalForm');for(const [k,v] of Object.entries(p)){const el=f.elements.namedItem(k);if(el&&v!=null)el.value=String(v).replace('.',',')}const colors=f.elements.namedItem('variant_colors'),sizes=f.elements.namedItem('variant_sizes');if(colors)colors.value=currentColors;if(sizes)sizes.value=currentSizes;const evt=new Event('input');colors?.dispatchEvent(evt);sizes?.dispatchEvent(evt)},0)
}
function addProduct(){productForm()}function editProduct(id){const p=products.find(x=>x.id===id);if(p)productForm(p)}
function transferStock(){
 const active=warehouses.filter(w=>w.is_active!==false);
 if(active.length<2){alert('Cadastre pelo menos dois estoques ativos para transferir.');return}
 const source=selectedWarehouseId||active[0].id;
 const destinations=active.filter(w=>w.id!==source);
 if(!products.some(p=>p.is_active!==false)){alert('Cadastre um produto antes de transferir.');return}
 const productOptions=products.filter(p=>p.is_active!==false).map(p=>({value:p.id,label:p.name+' ('+p.unit+')'}));
 const sourceOptions=active.map(w=>({value:w.id,label:w.name}));
 const destOptions=destinations.map(w=>({value:w.id,label:w.name}));
 modal('Transferir entre estoques',
  field('product_id','Produto','select',true,productOptions)+
  field('source_warehouse_id','Estoque de origem','select',true,sourceOptions)+
  field('destination_warehouse_id','Estoque de destino','select',true,destOptions)+
  field('quantity','Quantidade','number',true)+
  field('unit_cost','Custo unitário (R$)','number',true)+
  field('transfer_date','Data da transferência','date',true)+
  field('notes','Observações','text',false,null,true),
  async f=>{
   const data={product_id:f.get('product_id'),source_warehouse_id:f.get('source_warehouse_id'),destination_warehouse_id:f.get('destination_warehouse_id'),quantity:Number(f.get('quantity')),unit_cost:Number(f.get('unit_cost')||0),transfer_date:f.get('transfer_date')||today(),notes:f.get('notes')||null};
   if(data.source_warehouse_id===data.destination_warehouse_id)throw Error('Origem e destino devem ser diferentes.');
   if(data.quantity<=0||data.unit_cost<0)throw Error('Informe quantidade positiva e custo não negativo.');
   if(data.quantity>stockBalance(data.product_id,data.source_warehouse_id))throw Error('Saldo insuficiente no estoque de origem.');
   const {error}=await sb.rpc('fincro_transfer_inventory',{p_company_id:companyId,p_product_id:data.product_id,p_source_warehouse_id:data.source_warehouse_id,p_destination_warehouse_id:data.destination_warehouse_id,p_quantity:data.quantity,p_unit_cost:data.unit_cost,p_transfer_date:data.transfer_date,p_notes:data.notes});
   if(error)throw error;
   stockMovements=await q('inventory_movements','*','movement_date');
   renderInventory();
   alert('Transferência registrada. A saída e a entrada foram lançadas nos dois estoques.');
  });
 setTimeout(()=>{
  const f=$('modalForm');if(!f)return;
  const src=f.elements.namedItem('source_warehouse_id');if(src)src.value=source;
  const dst=f.elements.namedItem('destination_warehouse_id');if(dst&&destinations.length)dst.value=destinations[0].id;
  const date=f.elements.namedItem('transfer_date');if(date)date.value=today();
  const cost=f.elements.namedItem('unit_cost');if(cost)cost.value='0';
 },0);
}
function addStockMovement(productId=''){if(!selectedWarehouseId){alert('Cadastre ou selecione um estoque primeiro.');return}modal('Nova movimentação de estoque',field('product_id','Produto','select',true,products.filter(p=>p.is_active!==false).map(p=>({value:p.id,label:p.name})))+field('movement_type','Tipo','select',true,[{value:'in',label:'Entrada'},{value:'out',label:'Saída'},{value:'adjustment',label:'Ajuste positivo'}])+field('quantity','Quantidade','number')+field('unit_cost','Custo unitário (R$)','number',true)+field('movement_date','Data','date')+field('source','Origem/documento','text',false)+field('notes','Observações','text',false,null,true),async f=>{const data={company_id:companyId,product_id:f.get('product_id'),movement_type:f.get('movement_type'),quantity:Number(f.get('quantity')),unit_cost:Number(f.get('unit_cost')||0),movement_date:f.get('movement_date')||today(),source:f.get('source')||null,notes:f.get('notes')||null};if(!data.product_id||data.quantity<=0||data.unit_cost<0)throw Error('Produto, quantidade positiva e custo não negativo são obrigatórios.');if(data.movement_type==='out'&&stockBalance(data.product_id,selectedWarehouseId)<data.quantity)throw Error('Saldo insuficiente neste estoque.');const {error}=await sb.rpc('fincro_register_inventory_movement',{p_company_id:companyId,p_product_id:data.product_id,p_movement_type:data.movement_type,p_quantity:data.quantity,p_unit_cost:data.unit_cost,p_movement_date:data.movement_date,p_source:data.source,p_notes:data.notes,p_warehouse_id:selectedWarehouseId});if(error)throw error;stockMovements=await q('inventory_movements','*','movement_date');renderInventory()});if(productId){setTimeout(()=>{const sel=document.querySelector('#modalFields select[name="product_id"]');if(sel)sel.value=productId},0)}}



function serviceStatus(s){return ({draft:'Rascunho',active:'Ativo',suspended:'Suspenso',closed:'Encerrado',open:'Aberta',in_progress:'Em execução',completed:'Concluída',cancelled:'Cancelada',authorized:'Autorizada',rejected:'Rejeitada',pending:'Pendente',paid:'Paga',overdue:'Vencida'})[s]||s||'—'}
function renderServices(){if(!$('svcCatalogRows'))return;const pending=serviceCharges.filter(x=>!['paid','cancelled'].includes(x.charge_status)),paid=serviceCharges.filter(x=>x.charge_status==='paid'),overdue=pending.filter(x=>x.due_date&&x.due_date<today());$('svcContractsCount').textContent=serviceContracts.length;$('svcOpenOrders').textContent=serviceOrders.filter(x=>!['completed','cancelled'].includes(x.order_status)).length;$('svcNotesCount').textContent=serviceNotes.length;$('svcPendingAmount').textContent=money(pending.reduce((s,x)=>s+Number(x.amount||0),0));
$('svcCatalogRows').innerHTML=serviceCatalog.map(x=>'<tr><td>'+esc(x.service_code)+'</td><td>'+esc(x.name)+'</td><td>'+esc(x.unit)+'</td><td>'+money(x.unit_price)+'</td><td>'+(x.is_active?'Ativo':'Inativo')+'</td></tr>').join('')||'<tr><td colspan="5" class="empty">Nenhum serviço cadastrado.</td></tr>';
$('svcContractRows').innerHTML=serviceContracts.map(x=>'<tr><td>'+esc(x.contract_code)+'</td><td>'+esc(x.customer_name)+'</td><td>'+esc(x.start_date||'—')+' – '+esc(x.end_date||'—')+'</td><td>'+money(x.total_amount)+'</td><td>'+serviceStatus(x.contract_status)+'</td><td><button class="btn" onclick="cycleServiceContract(\''+x.id+'\')">Status</button></td></tr>').join('')||'<tr><td colspan="6" class="empty">Nenhum contrato cadastrado.</td></tr>';
$('svcOrderRows').innerHTML=serviceOrders.map(x=>'<tr><td>'+esc(x.order_code)+'</td><td>'+esc(x.customer_name)+'</td><td>'+esc(x.service_name)+'</td><td>'+esc(x.scheduled_date||'—')+'</td><td>'+esc(x.assigned_to||'—')+'</td><td>'+money(x.amount)+'</td><td>'+serviceStatus(x.order_status)+'</td><td><button class="btn" onclick="cycleServiceOrder(\''+x.id+'\')">Atualizar</button></td></tr>').join('')||'<tr><td colspan="8" class="empty">Nenhuma ordem de serviço.</td></tr>';
$('svcCteRows').innerHTML=serviceCtes.map(x=>'<tr><td>'+esc(x.recipient_name)+'</td><td>'+esc(x.origin_city||'—')+' → '+esc(x.destination_city||'—')+'</td><td>'+money(x.freight_amount)+'</td><td>'+serviceStatus(x.cte_status)+'</td><td>'+esc(x.access_key||x.protocol||'Registro interno')+'</td></tr>').join('')||'<tr><td colspan="5" class="empty">Nenhum CT-e registrado.</td></tr>';
$('svcNoteRows').innerHTML=serviceNotes.map(x=>'<tr><td>'+esc(x.customer_name)+'</td><td>'+esc(x.service_description)+'</td><td>'+esc(x.issue_date||'—')+'</td><td>'+money(x.service_amount)+'</td><td>'+serviceStatus(x.note_status)+'</td></tr>').join('')||'<tr><td colspan="5" class="empty">Nenhuma nota de serviço.</td></tr>';
$('svcChargeRows').innerHTML=serviceCharges.map(x=>'<tr><td>'+esc(x.charge_code)+'</td><td>'+esc(x.customer_name)+'</td><td>'+esc(x.description||'—')+'</td><td>'+esc(x.due_date||'—')+'</td><td>'+money(x.amount)+'</td><td>'+serviceStatus(x.charge_status)+'</td><td><button class="btn" onclick="toggleServiceCharge(\''+x.id+'\')">Marcar paga/pendente</button></td></tr>').join('')||'<tr><td colspan="7" class="empty">Nenhuma cobrança.</td></tr>';
$('svcCompletedOrders').textContent=serviceOrders.filter(x=>x.order_status==='completed').length;$('svcOrdersValue').textContent=money(serviceOrders.reduce((s,x)=>s+Number(x.amount||0),0));$('svcPaidAmount').textContent=money(paid.reduce((s,x)=>s+Number(x.amount||0),0));$('svcOverdueAmount').textContent=money(overdue.reduce((s,x)=>s+Number(x.amount||0),0))}
async function serviceInsert(table,row,list){const {data,error}=await sb.from(table).insert({...row,company_id:companyId,created_by:user.id}).select().single();if(error){alert('Não foi possível salvar: '+error.message);return}list.unshift(data);renderServices()}
function serviceAmount(label){const v=Number(String(prompt(label,'0')||'0').replace(',','.'));if(!Number.isFinite(v)||v<0){alert('Informe um valor válido.');return null}return v}
async function openServiceCatalogForm(){const name=prompt('Nome do serviço:');if(!name?.trim())return;const code=prompt('Código:','SRV-'+Date.now().toString().slice(-6))||'';if(!code.trim())return;const price=serviceAmount('Preço unitário (R$):');if(price===null)return;await serviceInsert('service_catalog',{service_code:code.trim(),name:name.trim(),unit:prompt('Unidade:','serviço')||'serviço',unit_price:price},serviceCatalog)}
async function openServiceContractForm(){const customer=prompt('Cliente / contratante:');if(!customer?.trim())return;const desc=prompt('Objeto do contrato:')||'',amount=serviceAmount('Valor total (R$):');if(amount===null)return;const start=prompt('Data inicial (AAAA-MM-DD):','')||null,end=prompt('Data final (AAAA-MM-DD):','')||null;await serviceInsert('service_contracts',{contract_code:'CTR-'+Date.now().toString().slice(-8),customer_name:customer.trim(),description:desc,total_amount:amount,start_date:start,end_date:end,contract_status:'active'},serviceContracts)}
async function openServiceOrderForm(){const customer=prompt('Cliente:');if(!customer?.trim())return;const service=prompt('Serviço solicitado:');if(!service?.trim())return;const desc=prompt('Descrição / escopo:')||'',date=prompt('Data prevista (AAAA-MM-DD):','')||null,assigned=prompt('Responsável:','')||'',amount=serviceAmount('Valor da ordem (R$):');if(amount===null)return;await serviceInsert('service_orders',{order_code:'OS-'+Date.now().toString().slice(-8),customer_name:customer.trim(),service_name:service.trim(),description:desc,scheduled_date:date,assigned_to:assigned,amount,order_status:'open'},serviceOrders)}
async function cycleServiceOrder(id){const x=serviceOrders.find(v=>v.id===id);if(!x)return;const states=['open','in_progress','completed','cancelled'],next=states[(states.indexOf(x.order_status)+1)%states.length];const {data,error}=await sb.from('service_orders').update({order_status:next,completed_at:next==='completed'?new Date().toISOString():x.completed_at}).eq('id',id).select().single();if(error){alert(error.message);return}serviceOrders=serviceOrders.map(v=>v.id===id?data:v);renderServices()}
async function cycleServiceContract(id){const x=serviceContracts.find(v=>v.id===id);if(!x)return;const states=['active','suspended','closed'],next=states[(states.indexOf(x.contract_status)+1)%states.length];const {data,error}=await sb.from('service_contracts').update({contract_status:next}).eq('id',id).select().single();if(error){alert(error.message);return}serviceContracts=serviceContracts.map(v=>v.id===id?data:v);renderServices()}
async function openServiceCteForm(){const recipient=prompt('Destinatário:');if(!recipient?.trim())return;const origin=prompt('Cidade de origem:')||'',dest=prompt('Cidade de destino:')||'',amount=serviceAmount('Valor do frete (R$):');if(amount===null)return;await serviceInsert('service_cte_records',{recipient_name:recipient.trim(),origin_city:origin,destination_city:dest,freight_amount:amount,cte_status:'draft',environment:'homologation',notes:'Registro interno; não transmitido à SEFAZ.'},serviceCtes)}
async function openServiceNoteForm(){const customer=prompt('Cliente / tomador:');if(!customer?.trim())return;const desc=prompt('Descrição do serviço:');if(!desc?.trim())return;const amount=serviceAmount('Valor do serviço (R$):');if(amount===null)return;await serviceInsert('service_notes',{customer_name:customer.trim(),service_description:desc.trim(),service_amount:amount,issue_date:today(),note_status:'draft',notes:'Rascunho interno; sem emissão fiscal.'},serviceNotes)}
async function openServiceChargeForm(){const customer=prompt('Cliente:');if(!customer?.trim())return;const desc=prompt('Descrição:')||'',amount=serviceAmount('Valor da cobrança (R$):');if(amount===null)return;await serviceInsert('service_charges',{charge_code:'COB-'+Date.now().toString().slice(-8),customer_name:customer.trim(),description:desc,amount,due_date:prompt('Vencimento (AAAA-MM-DD):',today())||today(),charge_status:'pending'},serviceCharges)}
async function toggleServiceCharge(id){const x=serviceCharges.find(v=>v.id===id);if(!x)return;const paid=x.charge_status!=='paid';const {data,error}=await sb.from('service_charges').update({charge_status:paid?'paid':'pending',paid_at:paid?new Date().toISOString():null}).eq('id',id).select().single();if(error){alert(error.message);return}serviceCharges=serviceCharges.map(v=>v.id===id?data:v);renderServices()}
function exportServiceReport(){const rows=[['Tipo','Código','Cliente','Descrição','Valor','Status']];serviceContracts.forEach(x=>rows.push(['Contrato',x.contract_code,x.customer_name,x.description||'',x.total_amount,x.contract_status]));serviceOrders.forEach(x=>rows.push(['Ordem de serviço',x.order_code,x.customer_name,x.service_name,x.amount,x.order_status]));serviceCharges.forEach(x=>rows.push(['Cobrança',x.charge_code,x.customer_name,x.description||'',x.amount,x.charge_status]));const csv='\ufeff'+rows.map(r=>r.map(v=>'"'+String(v??'').replaceAll('"','""')+'"').join(';')).join('\n'),a=document.createElement('a'),u=URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8'}));a.href=u;a.download='fincro-relatorio-servicos.csv';a.click();URL.revokeObjectURL(u)}

function logisticsStatusLabel(s){return ({awaiting_posting:'Aguardando postagem',posted:'Postado',in_transit:'Em trânsito',delivered:'Entregue',exception:'Ocorrência',cancelled:'Cancelado',requested:'Solicitada',authorized:'Autorizada',received:'Recebida',completed:'Concluída',rejected:'Recusada',draft:'Rascunho',paid:'Pago',pending:'Pendente',refunded:'Reembolsado'})[s]||s}
function renderLogistics(){
 if(!$('logShipmentRows'))return;
 $('logShipCount').textContent=logisticsShipments.length;
 $('logAwaiting').textContent=logisticsShipments.filter(x=>x.shipment_status==='awaiting_posting').length;
 $('logReturnCount').textContent=logisticsReturns.length;
 $('logOrderCount').textContent=logisticsOrders.length;
 $('logShipmentRows').innerHTML=logisticsShipments.map(x=>'<tr><td>'+esc(x.recipient_name)+'</td><td>'+esc(x.carrier||'—')+'</td><td>'+esc(x.tracking_code||'—')+'</td><td><span class="tag">'+logisticsStatusLabel(x.shipment_status)+'</span></td><td>'+money(x.shipping_cost||0)+'</td><td><button class="btn" onclick="printLogisticsLabel(\''+x.id+'\')">Etiqueta</button> <button class="btn" onclick="updateShipmentStatus(\''+x.id+'\')">Status</button></td></tr>').join('')||'<tr><td colspan="6" class="empty">Nenhum objeto de postagem cadastrado.</td></tr>';
 $('logReturnRows').innerHTML=logisticsReturns.map(x=>'<tr><td>'+esc(x.return_code)+'</td><td>'+esc(x.customer_name)+'</td><td>'+esc(x.reason||'—')+'</td><td>'+esc(x.return_type==='refund'?'Reembolso':x.return_type==='exchange'?'Troca':'Devolução')+'</td><td><span class="tag">'+logisticsStatusLabel(x.return_status)+'</span></td><td><button class="btn" onclick="updateReturnStatus(\''+x.id+'\')">Atualizar</button></td></tr>').join('')||'<tr><td colspan="6" class="empty">Nenhuma solicitação de logística reversa.</td></tr>';
 $('logOrderRows').innerHTML=logisticsOrders.map(x=>'<tr><td>'+esc(x.order_code)+'</td><td>'+esc(x.customer_name)+'</td><td>'+money(x.total_amount)+'</td><td>'+logisticsStatusLabel(x.payment_status)+'</td><td>'+logisticsStatusLabel(x.order_status)+'</td><td><button class="btn" onclick="createShipmentFromOrder(\''+x.id+'\')">Gerar postagem</button></td></tr>').join('')||'<tr><td colspan="6" class="empty">Nenhum pedido registrado.</td></tr>';
 const s=logisticsLabelSettings||{};
 for(const [id,v] of Object.entries({logLabelSize:s.paper_size||'100x150',logAutoPrint:String(!!s.auto_print),logSenderName:s.sender_name||'',logSenderDocument:s.sender_document||'',logSenderPostal:s.sender_postal_code||'',logSenderAddress:s.sender_address||'',logSenderCity:s.sender_city||'',logSenderState:s.sender_state||''}))if($(id))$(id).value=v;
}
async function openShipmentForm(){
 const recipient=prompt('Nome do destinatário:');if(!recipient?.trim())return;
 const carrier=prompt('Transportadora (opcional):')||'',tracking=prompt('Código de rastreamento (opcional):')||'',postal=prompt('CEP de destino:')||'',address=prompt('Endereço completo:')||'',city=prompt('Cidade:')||'',state=prompt('UF:')||'';
 const {data,error}=await sb.from('logistics_shipments').insert({company_id:companyId,recipient_name:recipient.trim(),carrier,tracking_code:tracking,postal_code:postal,address_line:address,city,state,shipment_status:'awaiting_posting',created_by:user.id}).select().single();
 if(error){alert('Erro ao cadastrar postagem: '+error.message);return}logisticsShipments.unshift(data);renderLogistics();if(logisticsLabelSettings?.auto_print)printLogisticsLabel(data.id);
}
async function openReturnForm(){
 const customer=prompt('Nome do cliente:');if(!customer?.trim())return;
 const reason=prompt('Motivo da devolução:')||'',kind=prompt('Tipo: troca, reembolso ou devolução','troca')||'troca';
 const type=kind.toLowerCase().startsWith('reemb')?'refund':kind.toLowerCase().startsWith('devol')?'return':'exchange';
 const code='DEV-'+Date.now().toString().slice(-8);
 const {data,error}=await sb.from('logistics_returns').insert({company_id:companyId,return_code:code,customer_name:customer.trim(),reason,return_type:type,return_status:'requested',created_by:user.id}).select().single();
 if(error){alert('Erro ao registrar logística reversa: '+error.message);return}logisticsReturns.unshift(data);renderLogistics();
}
async function openCheckoutForm(){
 const customer=prompt('Nome do cliente:');if(!customer?.trim())return;
 const phone=prompt('Telefone do cliente:')||'',email=prompt('E-mail do cliente:')||'',address=prompt('Endereço completo de entrega:')||'',city=prompt('Cidade:')||'',state=prompt('UF:')||'',postal=prompt('CEP:')||'';
 const subtotal=Number(String(prompt('Subtotal do pedido (R$):','0')||'0').replace(',','.')),shipping=Number(String(prompt('Frete (R$):','0')||'0').replace(',','.'));
 if(!Number.isFinite(subtotal)||!Number.isFinite(shipping)||subtotal<0||shipping<0){alert('Informe valores válidos.');return}
 const code='PED-'+Date.now().toString().slice(-8);
 const {data,error}=await sb.from('logistics_checkout_orders').insert({company_id:companyId,order_code:code,customer_name:customer.trim(),customer_phone:phone,customer_email:email,shipping_address:{address,city,state,postal_code:postal},subtotal,shipping_amount:shipping,total_amount:subtotal+shipping,payment_method:'a_definir',payment_status:'pending',order_status:'draft',created_by:user.id}).select().single();
 if(error){alert('Erro ao registrar pedido: '+error.message);return}logisticsOrders.unshift(data);renderLogistics();
}
async function createShipmentFromOrder(id){
 const o=logisticsOrders.find(x=>x.id===id);if(!o)return;
 const a=o.shipping_address||{},carrier=prompt('Transportadora:')||'',tracking=prompt('Código de rastreamento (se disponível):')||'';
 const {data,error}=await sb.from('logistics_shipments').insert({company_id:companyId,checkout_order_id:o.id,recipient_name:o.customer_name,recipient_phone:o.customer_phone,postal_code:a.postal_code||'',address_line:a.address||'',city:a.city||'',state:a.state||'',carrier,tracking_code:tracking,declared_value:o.total_amount,shipment_status:'awaiting_posting',created_by:user.id}).select().single();
 if(error){alert('Erro ao gerar postagem: '+error.message);return}logisticsShipments.unshift(data);renderLogistics();alert('Objeto de postagem criado. Ainda não foi transmitido à transportadora.');
}
async function updateShipmentStatus(id){
 const x=logisticsShipments.find(v=>v.id===id);if(!x)return;
 const opts=['awaiting_posting','posted','in_transit','delivered','exception','cancelled'];const current=opts.indexOf(x.shipment_status),next=opts[(current+1)%opts.length];
 const {data,error}=await sb.from('logistics_shipments').update({shipment_status:next,posted_at:next==='posted'?new Date().toISOString():x.posted_at,delivered_at:next==='delivered'?new Date().toISOString():x.delivered_at}).eq('id',id).select().single();
 if(error){alert(error.message);return}logisticsShipments=logisticsShipments.map(v=>v.id===id?data:v);renderLogistics();
}
async function updateReturnStatus(id){
 const x=logisticsReturns.find(v=>v.id===id);if(!x)return;
 const opts=['requested','authorized','received','completed','rejected'];const next=opts[(opts.indexOf(x.return_status)+1)%opts.length];
 const {data,error}=await sb.from('logistics_returns').update({return_status:next,received_at:next==='received'?new Date().toISOString():x.received_at}).eq('id',id).select().single();
 if(error){alert(error.message);return}logisticsReturns=logisticsReturns.map(v=>v.id===id?data:v);renderLogistics();
}
async function saveLogisticsLabelSettings(){
 const row={company_id:companyId,paper_size:$('logLabelSize').value,auto_print:$('logAutoPrint').value==='true',sender_name:$('logSenderName').value.trim(),sender_document:$('logSenderDocument').value.trim(),sender_postal_code:$('logSenderPostal').value.trim(),sender_address:$('logSenderAddress').value.trim(),sender_city:$('logSenderCity').value.trim(),sender_state:$('logSenderState').value.trim().toUpperCase()};
 const {data,error}=await sb.from('logistics_label_settings').upsert(row,{onConflict:'company_id'}).select().single();
 if(error){alert('Erro ao salvar etiquetas: '+error.message);return}logisticsLabelSettings=data;alert('Configurações de etiqueta salvas.');
}
function printLatestLogisticsLabel(){if(!logisticsShipments.length){alert('Cadastre um objeto de postagem primeiro.');return}printLogisticsLabel(logisticsShipments[0].id)}
function printLogisticsLabel(id){
 const x=logisticsShipments.find(v=>v.id===id);if(!x)return;const s=logisticsLabelSettings||{},size=s.paper_size||'100x150';
 const win=window.open('','_blank','width=800,height=700');if(!win){alert('Permita pop-ups para imprimir a etiqueta.');return}
 const safe=v=>esc(v||'—');
 win.document.write('<!doctype html><html><head><meta charset="utf-8"><title>Etiqueta '+safe(x.id.slice(0,8))+'</title><style>@page{size:'+size.replace(/[^0-9xA]/g,'')+'mm;margin:5mm}body{font:14px Arial;color:#111;margin:0}.label{border:2px solid #111;padding:12px}.big{font-size:22px;font-weight:bold;margin:14px 0}.muted{font-size:11px;color:#444}.line{border-top:1px solid #aaa;margin:10px 0}</style></head><body><div class="label">'+(s.include_sender!==false?'<b>REMETENTE</b><div>'+safe(s.sender_name)+'</div><div>'+safe(s.sender_document)+'</div><div>'+safe(s.sender_address)+'</div><div>'+safe(s.sender_postal_code)+' '+safe(s.sender_city)+'/'+safe(s.sender_state)+'</div>':'')+'<div class="line"></div><b>DESTINATÁRIO</b><div class="big">'+safe(x.recipient_name)+'</div><div>'+safe(x.address_line)+'</div><div>'+safe(x.postal_code)+' '+safe(x.city)+'/'+safe(x.state)+'</div><div>'+safe(x.recipient_phone)+'</div><div class="line"></div><b>RASTREAMENTO</b><div class="big">'+safe(x.tracking_code)+'</div><div class="muted">Etiqueta interna — não substitui etiqueta oficial da transportadora.</div></div><script>window.onload=()=>window.print()<\/script></body></html>');
 win.document.close();
 sb.from('logistics_shipments').update({label_printed_at:new Date().toISOString()}).eq('id',id).then(()=>{});
}

function fiscalModelLabel(m){return {NFE:'NF-e 55',NFCE:'NFC-e 65',NFSE:'NFS-e'}[m]||m}
function fiscalEnvLabel(e){return e==='production'?'Produção':'Homologação'}
function fiscalStatusLabel(s){return {draft:'Rascunho',queued:'Na fila',processing:'Processando',authorized:'Autorizada',rejected:'Rejeitada',cancelled:'Cancelada',denied:'Denegada',error:'Erro'}[s]||s}
async function fiscalVaultRequest(method='GET',formData=null){
 const {data:{session},error:sessionError}=await sb.auth.getSession();
 if(sessionError||!session?.access_token)throw new Error('Sua sessão expirou. Entre novamente no FINCRO PRO.');
 const headers={'Authorization':'Bearer '+session.access_token,'apikey':SUPABASE_PUBLISHABLE_KEY};
 const url=SUPABASE_URL+'/functions/v1/fiscal-certificate-vault'+(method==='GET'?'?company_id='+encodeURIComponent(companyId):'');
 const response=await fetch(url,{method,headers,body:formData||undefined});
 const result=await response.json().catch(()=>({error:'Resposta inválida do servidor.'}));
 if(!response.ok)throw new Error(result.error||'Falha ao comunicar com o cofre fiscal.');
 return result;
}
async function loadFiscalCertificateStatus(){
 const box=$('fiscalCertificateStatus');if(!box||!companyId)return;
 box.textContent='Consultando e validando certificado no cofre seguro...';
 try{
  const result=await fiscalVaultRequest('GET'),cert=result.certificates?.[0];
  if(!cert){box.textContent='Nenhum certificado cadastrado para esta empresa.';$('fiscalCertificate').textContent='Pendente';return}
  const when=cert.created_at?new Date(cert.created_at).toLocaleString('pt-BR'):'—';
  const labels={valid:'VALIDADO',expired:'VENCIDO',invalid:'INVÁLIDO',revoked:'REVOGADO',uploaded_pending_validation:'PENDENTE'};
  const cnpj=cert.certificate_cnpj?'CNPJ validado: '+cert.certificate_cnpj:'CNPJ não confirmado';
  const period=cert.valid_from&&cert.valid_until?'Validade: '+new Date(cert.valid_from).toLocaleDateString('pt-BR')+' até '+new Date(cert.valid_until).toLocaleDateString('pt-BR'):'Período de validade não confirmado';
  box.textContent=(result.message||'Certificado consultado.')+' Status: '+(labels[cert.certificate_status]||cert.certificate_status||'PENDENTE')+'. Arquivo: '+cert.original_file_name+'. Enviado em '+when+'. '+cnpj+'. '+period+'.';
  $('fiscalCertificate').textContent=labels[cert.certificate_status]||'Pendente';
 }catch(e){box.textContent='Não foi possível consultar/validar o certificado: '+e.message}
}
async function uploadFiscalCertificate(){
 const file=$('fiscalCertificateFile')?.files?.[0],password=$('fiscalCertificatePassword')?.value||'';
 if(!file){alert('Selecione o arquivo .PFX ou .P12.');return}
 if(!/\.(pfx|p12)$/i.test(file.name)){alert('Formato inválido. Selecione um arquivo .PFX ou .P12.');return}
 if(file.size<1||file.size>10*1024*1024){alert('O arquivo deve ter até 10 MB.');return}
 if(!password){alert('Informe a senha do certificado.');return}
 if(!confirm('Confirma o envio do certificado A1 e-CNPJ da empresa ativa? O arquivo e a senha serão enviados ao backend para criptografia.'))return;
 const button=$('fiscalCertificateUploadBtn'),box=$('fiscalCertificateStatus');
 button.disabled=true;box.textContent='Enviando e criptografando no backend...';
 try{
  const form=new FormData();form.append('company_id',companyId);form.append('certificate_file',file);form.append('certificate_password',password);
  const result=await fiscalVaultRequest('POST',form);
  $('fiscalCertificateFile').value='';$('fiscalCertificatePassword').value='';
  box.textContent=result.message||'Certificado recebido. Validação ainda pendente.';
  $('fiscalCertificate').textContent='Recebido — validar';
  await loadFiscalCertificateStatus();
 }catch(e){box.textContent='Falha no envio: '+e.message}
 finally{button.disabled=false}
}
function renderFiscal(){
 const model=$('fiscalModel')?.value||'NFE';
 const cfg=fiscalSettings.find(x=>x.fiscal_model===model);
 if($('fiscalEnv'))$('fiscalEnv').value=cfg?.environment||'homologation';
 if($('fiscalProvider'))$('fiscalProvider').value=cfg?.provider||'pending';
 if($('fiscalSeries'))$('fiscalSeries').value=cfg?.series||'';
 if($('fiscalNext'))$('fiscalNext').value=cfg?.next_number||1;
 if($('fiscalConfigStatus'))$('fiscalConfigStatus').textContent=cfg?.provider&&cfg.provider!=='pending'?'Rota selecionada; conexão e credenciais ainda precisam ser validadas.':'Integração externa ainda não configurada.';
 if($('fiscalDocCount'))$('fiscalDocCount').textContent=fiscalDocuments.length;
 if($('fiscalAuthorized'))$('fiscalAuthorized').textContent=fiscalDocuments.filter(x=>x.status==='authorized'&&x.protocol).length;
 if($('fiscalEnvironment'))$('fiscalEnvironment').textContent=fiscalSettings.some(x=>x.environment==='production')?'Configuração mista':'Homologação';
 if($('fiscalCertificate')&&!$('fiscalCertificateStatus'))$('fiscalCertificate').textContent='Pendente';
 if($('fiscalDocumentRows'))$('fiscalDocumentRows').innerHTML=fiscalDocuments.length?fiscalDocuments.map(d=>'<tr><td>'+fmt(String(d.created_at||'').slice(0,10))+'</td><td>'+fiscalModelLabel(d.fiscal_model)+'</td><td>'+fiscalEnvLabel(d.environment)+'</td><td>'+esc(d.recipient_name||'—')+'</td><td>'+money(d.total_amount)+'</td><td><span class="tag">'+fiscalStatusLabel(d.status)+'</span></td><td>'+esc(d.protocol||'—')+'</td></tr>').join(''):'<tr><td colspan="7" class="empty">Nenhum documento fiscal registrado.</td></tr>';
}
function loadFiscalModelSettings(){renderFiscal()}
async function loadFiscalData(){try{fiscalSettings=await q('fiscal_settings');fiscalDocuments=await q('fiscal_documents','*','created_at');renderFiscal()}catch(e){alert('Erro ao atualizar módulo fiscal: '+e.message)}}
async function saveFiscalSettings(){
 const model=$('fiscalModel').value,env=$('fiscalEnv').value,provider=$('fiscalProvider').value,series=$('fiscalSeries').value.trim()||null,next=Number($('fiscalNext').value||1);
 if(!Number.isInteger(next)||next<1){alert('Informe um próximo número válido.');return}
 const row={company_id:companyId,fiscal_model:model,environment:env,provider,series,next_number:next,enabled:false,configuration:{integration_status:'pending',certificate_status:'not_registered'}};
 const {data,error}=await sb.from('fiscal_settings').upsert(row,{onConflict:'company_id,fiscal_model'}).select().single();
 if(error){alert('Não foi possível salvar. A configuração exige perfil proprietário ou administrador: '+error.message);return}
 fiscalSettings=await q('fiscal_settings');renderFiscal();alert('Configuração salva. A transmissão continua bloqueada até a integração e validação do certificado A1.');
}
async function createFiscalDraft(){
 const model=$('fiscalDraftModel').value,amount=Number($('fiscalDraftAmount').value||0),recipient=$('fiscalDraftRecipient').value.trim(),taxId=$('fiscalDraftTaxId').value.replace(/\D/g,''),description=$('fiscalDraftDescription').value.trim();
 if(!Number.isFinite(amount)||amount<0){alert('Informe um valor válido.');return}
 if(!description){alert('Descreva a operação ou serviço.');return}
 const cfg=fiscalSettings.find(x=>x.fiscal_model===model),environment=cfg?.environment||'homologation';
 const row={company_id:companyId,fiscal_model:model,environment,status:'draft',total_amount:amount,recipient_name:recipient||null,recipient_tax_id:taxId||null,operation_description:description,request_payload:{draft_only:true,notice:'Rascunho interno sem transmissão e sem validade fiscal.'}};
 const {error}=await sb.from('fiscal_documents').insert(row);
 if(error){alert('Não foi possível salvar o rascunho: '+error.message);return}
 $('fiscalDraftAmount').value='0';$('fiscalDraftRecipient').value='';$('fiscalDraftTaxId').value='';$('fiscalDraftDescription').value='';
 await loadFiscalData();alert('Rascunho salvo. Nenhuma nota foi transmitida ao Fisco.');
}

function renderTaxes(){if(!$('taxRows'))return;const sum=arr=>arr.reduce((s,x)=>s+Number(x.amount||0),0);const open=taxObligations.filter(x=>x.status==='open'),over=taxObligations.filter(x=>x.status==='overdue'||(x.status==='open'&&x.due_date<today())),paid=taxObligations.filter(x=>x.status==='paid');$('taxOpen').textContent=money(sum(open));$('taxOverdue').textContent=money(sum(over));$('taxPaid').textContent=money(sum(paid));$('taxRows').innerHTML=taxObligations.map(t=>{const overdue=t.status==='open'&&t.due_date<today();return `<tr><td>${esc(t.tax_name)}</td><td>${fmt(t.competence)}</td><td>${fmt(t.due_date)}</td><td>${money(t.amount)}</td><td><span class="tag">${overdue?'Vencida':({open:'Em aberto',paid:'Paga',overdue:'Vencida',cancelled:'Cancelada'}[t.status])}</span></td><td>${t.status==='open'||overdue?`<button class="btn" onclick="payTax('${t.id}')">Marcar paga</button>`:''} <button class="btn danger" onclick="deleteCompanyRecord('tax_obligations','${t.id}','obrigação')">Excluir</button></td></tr>`}).join('')||'<tr><td colspan="6" class="empty">Nenhuma obrigação cadastrada.</td></tr>'}
function addTaxObligation(){modal('Nova obrigação tributária',field('tax_name','Tributo/obrigação','text',true,null,true)+field('competence','Competência','date')+field('due_date','Vencimento','date')+field('amount','Valor (R$)','number')+field('notes','Observações','text',false,null,true),async f=>{const data={company_id:companyId,tax_name:f.get('tax_name').trim(),competence:f.get('competence'),due_date:f.get('due_date'),amount:Number(f.get('amount')),notes:f.get('notes')||null,status:'open'};if(data.amount<0||!data.due_date)throw Error('Informe vencimento e valor válido.');const {error}=await sb.from('tax_obligations').insert(data);if(error)throw error})}
async function payTax(id){const t=taxObligations.find(x=>x.id===id);if(!t)return;if(!confirm('Confirma que esta obrigação foi paga? Será criado um lançamento de despesa liquidada no financeiro.'))return;try{await createExpenseOnce({ref:'FINCRO:TAX:'+id,description:'Pagamento de tributo - '+t.tax_name,amount:t.amount,date:today(),notes:'Gerado automaticamente pelo módulo de obrigações tributárias. Competência '+t.competence+'.'})}catch(e){alert('Não foi possível integrar o pagamento ao financeiro: '+e.message);return}const {error}=await sb.from('tax_obligations').update({status:'paid',paid_at:today()}).eq('id',id).eq('company_id',companyId);if(error){alert('O lançamento financeiro pode já ter sido criado. Atualize e tente novamente: '+error.message);return}await refreshAll()}

function exportStockReport(){const start=$('stockStart')?.value||'',end=$('stockEnd')?.value||'',arr=stockMovements.filter(m=>m.warehouse_id===selectedWarehouseId&&(!start||m.movement_date>=start)&&(!end||m.movement_date<=end)).sort((a,b)=>a.movement_date.localeCompare(b.movement_date));const rows=[['Estoque','Data','SKU','Produto','Movimento','Quantidade','Unidade','Custo unitário','Valor total','Origem','Observações'],...arr.map(m=>{const p=products.find(x=>x.id===m.product_id)||{};const type=({in:'Entrada',out:'Saída',adjustment:'Ajuste positivo'}[m.movement_type]||m.movement_type);return [warehouses.find(w=>w.id===m.warehouse_id)?.name||'',m.movement_date,p.sku||'',p.name||'',type,Number(m.quantity),p.unit||'',Number(m.unit_cost||0),Number(m.quantity)*Number(m.unit_cost||0),m.source||'',m.notes||'']})];downloadCSV(rows,'fincro-relatorio-estoque.csv')}


// CENTRAL DE AGENTES IA — primeira fase interna (consulta e rascunhos).
const AGENT_META = {
 finance:{title:'Agente Inteligente Financeiro',subtitle:'Análise financeira, fluxo de caixa, DRE, contas, orçamento e indicadores'}
};
let activeAgent='finance', activeAgentConversation=null, agentBusy=false;
function selectAgent(key){
 if(!AGENT_META[key])return;
 activeAgent=key;activeAgentConversation=null;
 document.querySelectorAll('.agent-choice').forEach(b=>b.classList.toggle('active',b.dataset.agent===key));
 $('agentTitle').textContent=AGENT_META[key].title;$('agentSubtitle').textContent=AGENT_META[key].subtitle;
 $('agentMessages').innerHTML='<div class="empty">Carregando histórico...</div>';
 loadAgentConversations();
}
async function loadAgentConversations(){
 if(!companyId||!user)return;
 const {data,error}=await sb.from('ai_agent_conversations').select('id,title,updated_at')
  .eq('company_id',companyId).eq('agent_key',activeAgent).order('updated_at',{ascending:false}).limit(12);
 if(error){$('agentHistory').textContent='Não foi possível carregar o histórico: '+error.message;return}
 const list=data||[];
 $('agentHistory').innerHTML=list.map(c=>'<button class="btn" data-conversation="'+c.id+'" onclick="openAgentConversation(\''+c.id+'\')">'+esc(c.title||'Conversa')+'</button>').join('')||'<span class="muted" style="font-size:11px">Nenhuma conversa anterior.</span>';
 if(activeAgentConversation&&list.some(c=>c.id===activeAgentConversation)){await openAgentConversation(activeAgentConversation)}
 else if(list.length){await openAgentConversation(list[0].id)}
 else{$('agentMessages').innerHTML='<div class="empty">Comece uma conversa com '+esc(AGENT_META[activeAgent].title)+'.</div>'}
}
async function openAgentConversation(id){
 activeAgentConversation=id;
 const {data,error}=await sb.from('ai_agent_messages').select('id,sender_role,content,created_at')
  .eq('company_id',companyId).eq('conversation_id',id).order('created_at',{ascending:true}).limit(80);
 if(error){$('agentMessages').textContent='Erro ao abrir conversa: '+error.message;return}
 renderAgentMessages(data||[]);
 document.querySelectorAll('#agentHistory button').forEach(b=>b.classList.toggle('primary',b.dataset.conversation===id));
}
function renderAgentMessages(messages){
 const root=$('agentMessages');
 root.innerHTML='';
 if(!messages.length){root.innerHTML='<div class="empty">Sem mensagens nesta conversa.</div>';return}
 messages.forEach(m=>{const el=document.createElement('div');el.className='agent-bubble '+(m.sender_role==='user'?'user':'assistant');el.textContent=m.content;root.appendChild(el)});
 root.scrollTop=root.scrollHeight;
}
function newAgentConversation(){activeAgentConversation=null;$('agentMessages').innerHTML='<div class="empty">Nova conversa. Escreva sua solicitação abaixo.</div>';document.querySelectorAll('#agentHistory button').forEach(b=>b.classList.remove('primary'))}
$('agentChatForm')?.addEventListener('submit',async e=>{
 e.preventDefault();if(agentBusy)return;
 const prompt=$('agentPrompt').value.trim();if(!prompt||!companyId)return;
 agentBusy=true;$('agentSendBtn').disabled=true;$('agentSendBtn').textContent='Aguarde...';
 const root=$('agentMessages');const pending=document.createElement('div');pending.className='agent-bubble user';pending.textContent=prompt;root.appendChild(pending);
 const loading=document.createElement('div');loading.className='agent-bubble assistant';loading.textContent='Analisando sua solicitação...';root.appendChild(loading);root.scrollTop=root.scrollHeight;
 $('agentPrompt').value='';
 try{
  const {data,error}=await sb.functions.invoke('internal-ai-agents',{body:{company_id:companyId,agent_key:activeAgent,message:prompt,conversation_id:activeAgentConversation}});
  if(error)throw error;
  if(data?.error)throw new Error(data.error);
  activeAgentConversation=data.conversation_id;
  await loadAgentConversations();
 }catch(err){
   let detail=err.message||'Erro desconhecido';
   try{if(err.context&&typeof err.context.json==='function'){const payload=await err.context.json();if(payload?.error)detail=payload.error}}catch(_){}
   loading.textContent='Não foi possível obter a resposta: '+detail;
 }finally{
  agentBusy=false;$('agentSendBtn').disabled=false;$('agentSendBtn').textContent='Enviar mensagem ↑';
 }
});

function updateAgentAccess(){
 const role=companyRoles[companyId]||'';
 const allowed=['owner','admin','manager'].includes(role);
 document.querySelectorAll('[data-page="agents"]').forEach(el=>el.classList.toggle('hidden',!allowed));
 const page=$('agents');if(page&&!allowed&&page.classList.contains('active')){page.classList.remove('active');const dashboard=$('dashboard');dashboard?.classList.add('active');document.querySelectorAll('.nav').forEach(n=>n.classList.toggle('active',n.dataset.page==='dashboard'))}
}
