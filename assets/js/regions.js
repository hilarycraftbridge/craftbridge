// Africa regions - full list in africa_regions.json in Developer Pack. Simplified starter: NG, GH, KE, ZA, EG + Others
const REGIONS = {
 NG:{name:"Nigeria",currency:"NGN",symbol:"₦",states:["Abia","Adamawa","Akwa Ibom","Anambra","Bauchi","Bayelsa","Benue","Borno","Cross River","Delta","Ebonyi","Edo","Ekiti","Enugu","Gombe","Imo","Jigawa","Kaduna","Kano","Katsina","Kebbi","Kogi","Kwara","Lagos","Nasarawa","Niger","Ogun","Ondo","Osun","Oyo","Plateau","Rivers","Sokoto","Taraba","Yobe","Zamfara","FCT - Abuja"]},
 GH:{name:"Ghana",currency:"GHS",symbol:"GH₵",states:["Greater Accra","Ashanti","Western","Eastern","Central","Volta","Northern","Upper East","Upper West","Bono","Bono East","Ahafo","Savannah","North East","Oti","Western North"]},
 KE:{name:"Kenya",currency:"KES",symbol:"KSh",states:["Nairobi","Mombasa","Kisumu","Nakuru","Kiambu","Machakos","Other"]},
 ZA:{name:"South Africa",currency:"ZAR",symbol:"R",states:["Gauteng","Western Cape","KwaZulu-Natal","Eastern Cape","Limpopo","Mpumalanga","North West","Free State","Northern Cape"]},
 EG:{name:"Egypt",currency:"EGP",symbol:"E£",states:["Cairo","Giza","Alexandria","Luxor","Aswan","Other"]},
 ET:{name:"Ethiopia",currency:"ETB",symbol:"Br",states:["Addis Ababa","Oromia","Amhara","Other"]},
 TZ:{name:"Tanzania",currency:"TZS",symbol:"TSh",states:["Dar es Salaam","Dodoma","Arusha","Other"]},
 UG:{name:"Uganda",currency:"UGX",symbol:"USh",states:["Kampala","Wakiso","Other"]},
 MA:{name:"Morocco",currency:"MAD",symbol:"MAD",states:["Casablanca","Rabat","Marrakech","Other"]},
 SN:{name:"Senegal",currency:"XOF",symbol:"FCFA",states:["Dakar","Thies","Other"]},
 CM:{name:"Cameroon",currency:"XAF",symbol:"FCFA",states:["Douala","Yaounde","Other"]},
 CI:{name:"Côte d'Ivoire",currency:"XOF",symbol:"FCFA",states:["Abidjan","Bouake","Other"]},
 AO:{name:"Angola",currency:"AOA",symbol:"Kz",states:["Luanda","Benguela","Other"]},
 ZM:{name:"Zambia",currency:"ZMW",symbol:"ZK",states:["Lusaka","Copperbelt","Other"]},
 ZW:{name:"Zimbabwe",currency:"ZWL",symbol:"$",states:["Harare","Bulawayo","Other"]},
 RW:{name:"Rwanda",currency:"RWF",symbol:"RWF",states:["Kigali","Eastern","Western","Other"]},
};
let selectedCountry='NG', selectedState='Rivers';
function initRegions(){
  const c=document.getElementById('country'); c.innerHTML='';
  Object.keys(REGIONS).forEach(k=>{const o=document.createElement('option');o.value=k;o.textContent=REGIONS[k].name+' ('+k+')';if(k==='NG')o.selected=true;c.appendChild(o)});
  c.onchange=()=>{selectedCountry=c.value; fillStates();}; fillStates();
}
function fillStates(){
  const s=document.getElementById('state'); s.innerHTML='';
  REGIONS[selectedCountry].states.forEach(st=>{const o=document.createElement('option');o.value=st;o.textContent=st;if(st==='Rivers')o.selected=true;s.appendChild(o)});
  s.onchange=()=>{selectedState=s.value};
}
function applyRegion(){ selectedCountry=document.getElementById('country').value; selectedState=document.getElementById('state').value; document.getElementById('regionLabel').textContent='— '+REGIONS[selectedCountry].name+' / '+selectedState; loadDirectory(); }
