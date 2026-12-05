const data = {
  donors: {title:"Donors",desc:"Manage registered blood donors.",cols:["Name","Age","Blood Group","Phone","City","Email"],fields:["Name","Age","Blood Group","Phone","City","Email"],rows:[
    ["Rohi Sharma","22","A+","9876543210","Mumbai","rohi@gmail.com"],["Amit Patil","25","B+","9876543211","Thane","amit@gmail.com"],["Sneha More","21","O+","9876543212","Pune","sneha@gmail.com"],["Mahika Desai","24","AB+","9876543213","Dombivli","mahika@gmail.com"],["Priya Shah","23","A-","9876543214","Kalyan","priya@gmail.com"]]},
  recipients:{title:"Recipients",desc:"Manage people requesting blood.",cols:["Name","Age","Blood Group","Phone","City","Gender","Hospital ID"],fields:["Name","Age","Blood Group","Phone","City","Gender","Hospital ID"],rows:[["Bhagyesh Bachhav","19","O+","8668962961","Ambernath","Male","1"],["Anjali Verma","30","B+","9988776651","Thane","Female","2"],["Manish Yadav","45","O+","9988776652","Pune","Male","3"]]},
  hospitals:{title:"Hospitals",desc:"View and manage registered hospitals.",cols:["Hospital ID","Address","City","Phone","Register Number","Contact Person"],fields:["Hospital ID","Address","City","Phone","Register Number","Contact Person"],rows:[[1,"AB Road","Mumbai","111222233","2","79606905"],[2,"Bajaj Road","Navi Mumbai","22221333","1","7506905"]]},
  blood_banks:{title:"Blood Banks",desc:"Manage blood bank locations and contact details.",cols:["Bank Name","Address","City","State","Phone","Email"],fields:["Bank Name","Address","City","State","Phone","Email"],rows:[["Life Care Blood Bank","MG Road","Mumbai","Maharashtra","9876543210","lifecare@gmail.com"],["Red Cross Blood Bank","FC Road","Pune","Maharashtra","9876543211","redcross@gmail.com"],["City Blood Bank","Andheri","Mumbai","Maharashtra","9876543212","cityblood@gmail.com"]]},
  blood_stock:{title:"Blood Stock",desc:"Track available blood units and expiry dates.",cols:["Bank ID","Blood Group","Component","Units Available","Collection Date","Expiry Date"],fields:["Bank ID","Blood Group","Component","Units Available","Collection Date","Expiry Date"],rows:[[1,"A+","Whole Blood",20,"2026-11-01","2026-12-13"],[2,"B+","Plasma",15,"2026-11-02","2027-11-02"],[3,"O+","Platelets",10,"2026-11-03","2026-11-08"],[4,"AB+","Whole Blood",25,"2026-11-04","2026-12-16"]]},
  blood_donation:{title:"Donations",desc:"View blood donation records.",cols:["Donor ID","Bank ID","Donation Date","Blood Group","Quantity (ml)","Hemoglobin","Status"],fields:["Donor ID","Bank ID","Donation Date","Blood Group","Quantity (ml)","Hemoglobin","Status"],rows:[[1,1,"2026-01-10","A+",250,14,"Done"],[2,2,"2026-01-12","B+",300,13,"Done"],[3,1,"2026-01-15","O+",200,15,"Pending"]]},
  blood_request:{title:"Blood Requests",desc:"Track requests received from recipients and hospitals.",cols:["Recipient ID","Hospital ID","Blood Group","Request Date","Priority","Status"],fields:["Recipient ID","Hospital ID","Blood Group","Request Date","Priority","Status"],rows:[[1,1,"A+","2026-02-01","High","Pending"],[2,2,"B+","2026-02-02","Low","Done"],[3,3,"O+","2026-02-03","High","Done"]]},
  blood_transaction:{title:"Transactions",desc:"Monitor blood issue, donation, transfer and return transactions.",cols:["Request ID","Stock ID","Date","Units Issued","Type","Status"],fields:["Request ID","Stock ID","Date","Units Issued","Type","Status"],rows:[[1,1,"2026-03-31",2,"Donation","Completed"],[2,2,"2026-08-11",1,"Donation","Completed"],[3,3,"2025-03-01",3,"Issue","Pending"]]},
  doctors:{title:"Doctors",desc:"Manage doctors associated with hospitals.",cols:["Doctor Name","Specialization","Hospital ID","Phone","Email","Experience"],fields:["Doctor Name","Specialization","Hospital ID","Phone","Email","Experience"],rows:[["Dr. Rajesh Mehta","Cardiology",1,"9876501001","rajesh.mehta@example.com",15],["Dr. Sneha Kulkarni","Pediatrics",2,"9876501002","sneha.kulkarni@example.com",8]]},
  staff:{title:"Staff",desc:"Manage blood bank staff details.",cols:["Staff Name","Gender","Phone","Email","Address","Role","Salary"],fields:["Staff Name","Gender","Phone","Email","Address","Role","Salary"],rows:[["Ramesh Yadav","Male","9123401001","ramesh.yadav@example.com","Vashi, Navi Mumbai","Helper","15000"],["Sunita Pawar","Female","9123401002","sunita.pawar@example.com","Nerul, Navi Mumbai","Nurse","28000"]]},
  blood_test:{title:"Blood Tests",desc:"View screening and blood test results.",cols:["Donation ID","Donor ID","Blood Group","HIV","Hepatitis","Malaria","Test Date"],fields:["Donation ID","Donor ID","Blood Group","HIV Result","Hepatitis Result","Malaria Result","Test Date"],rows:[[1,1,"A+","Negative","Negative","Negative","2026-10-01"],[2,2,"B+","Negative","Negative","Negative","2026-10-03"],[6,6,"O-","Negative","Positive","Negative","2026-10-12"]]},
  appointment:{title:"Appointments",desc:"Schedule and manage donor appointments.",cols:["Donor ID","Bank ID","Date","Time","Purpose","Status","Remarks"],fields:["Donor ID","Bank ID","Date","Time","Purpose","Status","Remarks"],rows:[[1,1,"2026-12-01","09:00","Blood Donation","Scheduled","First time donor"],[2,2,"2026-12-02","09:30","Blood Donation","Scheduled",""],[4,4,"2026-12-04","10:30","Blood Donation","Completed","Donated 350 ml"]]}
};

let current = "donors", editIndex = -1;
const $ = id => document.getElementById(id);
const storageKey = "lifeline_frontend_data";
function loadData(){const saved=localStorage.getItem(storageKey);if(saved){try{const parsed=JSON.parse(saved);Object.keys(parsed).forEach(k=>{if(data[k])data[k].rows=parsed[k]})}catch(e){}}}
function saveData(){const out={};Object.keys(data).forEach(k=>out[k]=data[k].rows);localStorage.setItem(storageKey,JSON.stringify(out))}
function showToast(msg){$("toast").textContent=msg;$("toast").classList.add("show");setTimeout(()=>$("toast").classList.remove("show"),2200)}
function escapeHtml(v){return String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]))}
function statusClass(v){let s=String(v).toLowerCase();return s.includes("pending")||s.includes("scheduled")?"pending":s.includes("cancel")||s.includes("positive")?"cancelled":""}
function navigate(key){
  if(key==="dashboard"){$("dashboard").classList.add("active");$("modulePage").classList.remove("active");$("crumb").textContent="Dashboard"}
  else{current=key;const d=data[key];$("dashboard").classList.remove("active");$("modulePage").classList.add("active");$("crumb").textContent=d.title;$("moduleTitle").textContent=d.title;$("moduleDescription").textContent=d.desc;renderTable()}
  document.querySelectorAll(".nav-link").forEach(b=>b.classList.toggle("active",b.dataset.page===key));
  $("sidebar").classList.remove("open");
}
function renderTable(){
 const d=data[current],q=$("searchInput").value.toLowerCase(),rows=d.rows.map((r,i)=>({r,i})).filter(x=>x.r.join(" ").toLowerCase().includes(q));
 $("tableHead").innerHTML="<tr>"+d.cols.map(c=>`<th>${escapeHtml(c.toUpperCase())}</th>`).join("")+"<th>ACTIONS</th></tr>";
 $("tableBody").innerHTML=rows.map(({r,i})=>"<tr>"+r.map(v=>`<td>${escapeHtml(v)}</td>`).join("")+`<td><button class="action-btn" data-edit="${i}">Edit</button><button class="action-btn delete-btn" data-delete="${i}">Delete</button></td></tr>`).join("");
 $("recordCount").textContent=`${rows.length} record(s)`;$("emptyNote").hidden=rows.length>0;
}
function openForm(index=-1){
 editIndex=index;const d=data[current];$("formTitle").textContent=index<0?`Add ${d.title.slice(0,-1)}`:"Edit Record";
 $("formFields").innerHTML=d.fields.map((f,i)=>{let type=/date/i.test(f)?"date":/time/i.test(f)?"time":/email/i.test(f)?"email":/age|quantity|units|hemoglobin|experience|salary|id|number/i.test(f)?"number":"text";return `<div class="field"><label>${escapeHtml(f)}</label><input name="f${i}" type="${type}" value="${index<0?"":escapeHtml(d.rows[index][i])}" placeholder="Enter ${escapeHtml(f.toLowerCase())}" ${i===0?"required":""}></div>`}).join("");
 $("modalBackdrop").classList.add("show");
}
function closeForm(){$("modalBackdrop").classList.remove("show")}
document.querySelectorAll(".nav-link").forEach(b=>b.addEventListener("click",()=>navigate(b.dataset.page)));
document.querySelectorAll("[data-open]").forEach(b=>b.addEventListener("click",()=>navigate(b.dataset.open)));
$("searchInput").addEventListener("input",renderTable);
$("addButton").addEventListener("click",()=>openForm());
$("tableBody").addEventListener("click",e=>{let edit=e.target.dataset.edit,del=e.target.dataset.delete;if(edit!==undefined)openForm(Number(edit));if(del!==undefined&&confirm("Delete this record?")){data[current].rows.splice(Number(del),1);saveData();renderTable();showToast("Record deleted")}});
$("recordForm").addEventListener("submit",e=>{e.preventDefault();const d=data[current],values=d.fields.map((_,i)=>new FormData(e.target).get("f"+i)||"");if(editIndex<0)d.rows.push(values);else d.rows[editIndex]=values;saveData();closeForm();renderTable();showToast("Record saved in this browser")});
$("closeModal").onclick=closeForm;$("cancelModal").onclick=closeForm;
$("modalBackdrop").addEventListener("click",e=>{if(e.target===$("modalBackdrop"))closeForm()});
$("menuToggle").onclick=()=>$("sidebar").classList.toggle("open");
loadData();
$("today").textContent=new Date().toLocaleDateString("en-IN",{day:"2-digit",month:"short",year:"numeric"});
$("recentDonors").innerHTML=data.donors.rows.slice(0,4).map(r=>`<tr><td><span class="person"><span class="mini-avatar">${escapeHtml(r[0][0])}</span>${escapeHtml(r[0])}</span></td><td><b>${escapeHtml(r[2])}</b></td><td>${escapeHtml(r[4])}</td><td>${escapeHtml(r[3])}</td><td><span class="status">Registered</span></td></tr>`).join("");
