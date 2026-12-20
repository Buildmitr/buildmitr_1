/* BuildMitr — client questionnaire: the question list.
   Used by the public form (q.html) and by the app (qn.js) to show answers.
   A section or a question shows only when it fits what the client picked:
     svc — the services it is for (Architecture arch, Structural design str, Construction con, Interiors int); 'all' or none = every service
     pt  — the project types it is for (none = every type);  ptx — project types it is NOT for
   Question ids never change once in use: answers are saved under them. */
(function(){
var SVC=[['arch','Architecture','Plans, elevations, 3D views and approval drawings'],
  ['str','Structural design','Column, beam, slab and footing design'],
  ['con','Construction','Building it — turnkey or labour contract'],
  ['int','Interiors','Kitchen, wardrobes, furniture, false ceiling and décor']];
var PT=[['house','Independent house / villa','Your own home on your plot'],
  ['flat','Flat in an apartment','Your own flat — mostly interiors'],
  ['apt','Apartment building','A building with several flats'],
  ['com','Commercial','Shops, offices, showroom, hotel, restaurant'],
  ['ind','Industrial / warehouse','Factory, shed, godown, workshop'],
  ['layout','Layout / plotting','Land divided into plots, roads and amenities'],
  ['inst','Institutional','School, hospital, temple, community hall'],
  ['reno','Renovation / extension','Changes to an existing building'],
  ['other','Other','Something else — tell us below']];
var FACING=['North','South','East','West','North-East','North-West','South-East','South-West','Not sure'];
var OPT={ph:'Optional — write anything we should know'};
function X(sec,extra){var q={id:'x_'+sec,l:'Anything else you would like to add?',t:'textarea',ph:OPT.ph};for(var k in extra)q[k]=extra[k];return q;}
var HOME=['house','flat','reno'];
var S=[
 {id:'start',title:'About you',svc:'all',intro:'A few details so we can reach you.',qs:[
  {id:'name',l:'Your full name',t:'text',req:1,core:1,ph:'e.g. Ravi Kumar'},
  {id:'phone',l:'Mobile / WhatsApp number',t:'phone',req:1,core:1,ph:'10-digit mobile number'},
  {id:'email',l:'Email',t:'email',ph:'name@example.com'},
  {id:'city',l:'City / area where you live now',t:'text',ph:'e.g. JP Nagar, Bangalore'},
  {id:'ptype',l:'Type of project',t:'ptype',req:1,core:1,help:'The questions change to suit your project.'},
  {id:'svc',l:'What do you need?',t:'svc',req:1,core:1,help:'Pick one or more. Only the questions for what you pick will be shown.'},
  X('start')]},
 {id:'family',title:'Your family',svc:['arch','con','int'],pt:HOME,intro:'This helps us plan spaces that fit how you live.',qs:[
  {id:'members',l:'People who will live in the house',t:'chips',o:['1–2','3–4','5–6','7 or more']},
  {id:'elders',l:'Elderly members or anyone with mobility needs?',t:'yn',help:'We can plan a ground-floor bedroom, ramps or a lift.'},
  {id:'kids',l:'Children at home?',t:'yn'},
  {id:'wfh',l:'Anyone working from home?',t:'yn'},
  {id:'guests',l:'Guests who stay over',t:'chips',o:['Rarely','A few times a year','Often'],svc:['arch','con']},
  {id:'use',l:'The house is for',t:'chips',o:['Own use','Own use + rental floors','Rental / investment'],pt:['house','reno'],svc:['arch','con']},
  {id:'decide',l:'Who will take the final decisions?',t:'text',ph:'e.g. Me and my wife'},
  {id:'future',l:'Plans for the next 10–15 years',t:'textarea',ph:'e.g. parents moving in, children\'s rooms, adding a floor later',svc:['arch','con']},
  X('family')]},
 {id:'site',title:'Your site',svc:'all',intro:'Where the project is. Photos help a lot.',qs:[
  {id:'loc',l:'Site location',t:'location',help:'At the site? Tap "Use my current location". Otherwise paste a Google Maps link.'},
  {id:'addr',l:'Address / survey or plot number',t:'textarea'},
  {id:'dims',l:'Plot dimensions',t:'dims',help:'In feet. For a regular plot, front and one side are enough.',svc:['arch','str','con'],ptx:['flat','layout']},
  {id:'land',l:'Total land area',t:'text',ph:'e.g. 5 acres, or 20,000 sq ft',svc:['arch','str','con'],pt:['layout','ind','inst','com']},
  {id:'facing',l:'Plot facing (road side)',t:'select',o:FACING,svc:['arch','con'],ptx:['flat']},
  {id:'corner',l:'Corner plot?',t:'yn',svc:['arch','con'],ptx:['flat','layout']},
  {id:'road',l:'Road width(s) in front',t:'text',ph:'e.g. 30 ft',svc:['arch','con'],ptx:['flat']},
  {id:'level',l:'Land level compared to the road',t:'chips',o:['Higher','Same','Lower','Not sure'],svc:['arch','str','con'],ptx:['flat']},
  {id:'soil',l:'Soil type',t:'select',o:['Hard murrum','Red soil','Black cotton soil','Rock','Filled-up soil','Not known'],svc:['str','con'],ptx:['flat']},
  {id:'existing',l:'What is on the site now?',t:'chips',o:['Empty land','Old building to demolish','Building to extend / renovate'],svc:['arch','str','con'],ptx:['flat']},
  {id:'utilities',l:'Available at the site',t:'multi',o:['Municipal water','Borewell','Electricity','Underground drainage','None yet'],svc:['arch','con'],ptx:['flat']},
  {id:'auth',l:'Approving authority',t:'select',o:['BBMP','BDA','BMRDA','GHMC','HMDA','DTCP','Gram panchayat','Other','Not sure'],svc:['arch','str','con'],ptx:['flat']},
  {id:'sitepics',l:'Photos of the site',t:'files',img:1,max:8,help:'Front view, road and surroundings — or the rooms, for interiors.'},
  {id:'docs',l:'Documents (optional)',t:'files',max:6,help:'Sale deed, khata / patta, survey sketch or an old plan. PDF or photo.',svc:['arch','str','con']},
  X('site')]},
 {id:'budget',title:'Budget & timeline',svc:'all',qs:[
  {id:'budget',l:'Total budget for the project',t:'select',o:['Under ₹25 lakh','₹25–50 lakh','₹50 lakh – ₹1 crore','₹1–2 crore','₹2–5 crore','Above ₹5 crore','Not decided yet'],svc:['arch','con']},
  {id:'flex',l:'Is the budget',t:'chips',o:['Fixed','A little flexible','Flexible for the right design'],svc:['arch','con','int']},
  {id:'start',l:'When would you like to start?',t:'chips',o:['Immediately','In 1–3 months','In 3–6 months','After 6 months','Just exploring']},
  {id:'need_by',l:'When do you need the drawings / design?',t:'chips',o:['Within 2 weeks','Within a month','In 1–3 months','No hurry'],svc:['arch','str']},
  {id:'movein',l:'Target move-in / opening date',t:'month',svc:['arch','con','int'],ptx:['layout']},
  {id:'muhurtham',l:'Any important date (bhoomi pooja, gruhapravesam, opening)?',t:'date',svc:['arch','con','int']},
  {id:'loan',l:'Taking a loan for the project?',t:'yn',svc:['con']},
  {id:'refs',l:'Reference images you like',t:'files',img:1,max:10,help:'Screenshots from Instagram, Pinterest or photos of buildings you like.',svc:['arch','con','int']},
  {id:'reflinks',l:'Links to designs you like',t:'textarea',ph:'Instagram / Pinterest / YouTube links, one per line',svc:['arch','con','int']},
  X('budget')]},
 {id:'arch',title:'Design & planning',svc:['arch','con'],intro:'Tell us about the building you have in mind.',qs:[
  {id:'floors',l:'Number of floors',t:'chips',o:['Ground only','G+1','G+2','G+3','G+4 and above'],ptx:['layout','flat']},
  {id:'stilt',l:'Stilt / cellar parking?',t:'chips',o:['Stilt','Cellar','Both','No'],pt:['house','apt','com','inst','reno','other']},
  {id:'cars',l:'Parking needed',t:'chips',o:['1 car','2 cars','3–10 cars','More than 10 cars','Two-wheelers only'],ptx:['layout','flat']},
  {id:'bhk',l:'Bedrooms',t:'chips',o:['1','2','3','4','5 or more'],pt:['house','reno']},
  {id:'toilets',l:'Attached toilet for every bedroom?',t:'yn',pt:['house','reno']},
  {id:'rooms',l:'Spaces you want',t:'multi',o:['Pooja room','Home office / study','Guest room on ground floor','Family lounge / TV room','Home theatre','Gym','Store room','Utility / wash area','Servant / driver room','Double-height living','Courtyard','Balconies / sit-outs','Terrace garden','Party area on terrace'],pt:['house','reno']},
  {id:'kitchen',l:'Kitchen',t:'chips',o:['Open to dining','Closed','Semi-open','Kitchen + separate wet kitchen'],pt:['house','reno']},
  {id:'rental',l:'Rental units needed?',t:'text',ph:'e.g. 2 × 1BHK on first floor',pt:['house']},
  {id:'units',l:'Flats: how many and what sizes?',t:'text',ph:'e.g. 16 flats — 8 × 2BHK, 8 × 3BHK',pt:['apt']},
  {id:'apt_amen',l:'Amenities',t:'multi',o:['Lift','Generator backup','Gym','Clubhouse','Swimming pool','Children\'s play area','STP','Security cabin','Rooftop garden'],pt:['apt']},
  {id:'comuse',l:'What will the building be used for?',t:'multi',o:['Shops','Offices','Showroom','Restaurant / café','Hotel / lodge','Clinic / hospital','Banquet / function hall','Rental floors'],pt:['com']},
  {id:'indtype',l:'Type of building',t:'chips',o:['Factory','Warehouse / godown','Workshop','Cold storage','Other'],pt:['ind']},
  {id:'indsize',l:'Shed size',t:'text',ph:'e.g. 100 × 60 ft, 25 ft clear height',pt:['ind']},
  {id:'crane',l:'EOT crane needed?',t:'yn',pt:['ind']},
  {id:'indproc',l:'Process, machines or loads we should know',t:'textarea',pt:['ind']},
  {id:'plots',l:'Number and size of plots wanted',t:'text',ph:'e.g. 60 plots of 30 × 40 ft',pt:['layout']},
  {id:'lapp',l:'Layout approval from',t:'chips',o:['DTCP','HMDA','BMRDA / BDA','Panchayat','Not sure'],pt:['layout']},
  {id:'lamen',l:'Layout amenities',t:'multi',o:['Black-top roads','Drainage','Water supply','Street lights','Park','Compound wall','Gated entry arch','Electrical lines'],pt:['layout']},
  {id:'instuse',l:'What is the building for?',t:'text',ph:'e.g. school for 500 students',pt:['inst']},
  {id:'renowork',l:'Work needed',t:'multi',o:['Add a floor','Extend rooms','Full renovation','New elevation','Kitchen / bathrooms','Repairs / leakage'],pt:['reno']},
  {id:'lift',l:'Lift',t:'chips',o:['Needed now','Space for later','Not needed'],pt:['house','com','inst','reno','other']},
  {id:'vastu',l:'Vastu',t:'chips',o:['Strictly','Where possible','Not needed'],ptx:['ind']},
  {id:'style',l:'Elevation style',t:'multi',o:['Modern','Contemporary','Minimal','Traditional','Kerala style','Colonial','Not sure — suggest'],ptx:['layout','ind','flat']},
  {id:'roof',l:'Roof',t:'chips',o:['Flat RCC','Sloped','Partly sloped','Metal sheet (PEB)','Not sure'],ptx:['layout','flat']},
  {id:'finish',l:'Exterior finishes you like',t:'multi',o:['Paint','Texture','Stone cladding','Wood / HPL cladding','Glass','ACP','Exposed brick'],ptx:['layout','ind','flat']},
  {id:'light',l:'Most important for you',t:'multi',o:['Natural light','Cross ventilation','Privacy from road','Garden / greenery','Low maintenance','Energy saving'],ptx:['layout','ind']},
  {id:'archnote',l:'Anything else about the design?',t:'textarea',ph:OPT.ph}]},
 {id:'str',title:'Structural design',svc:['str'],intro:'For the structural design of your building.',qs:[
  {id:'sfloors',l:'Number of floors to design for',t:'chips',o:['G+1','G+2','G+3','G+4 and above','With cellar / basement'],ptx:['ind','layout']},
  {id:'sfuture',l:'Floors you may add later',t:'text',ph:'e.g. one more floor after 5 years',ptx:['layout']},
  {id:'sframe',l:'Structure type',t:'chips',o:['RCC framed','Steel / PEB','RCC + steel roof','Not sure'],pt:['ind','com','inst','other']},
  {id:'archdwg',l:'Architectural drawings ready?',t:'chips',o:['Yes — final','Draft only','Not yet']},
  {id:'dwgs',l:'Upload architectural drawings',t:'files',max:6,help:'PDF or photos of the floor plans and sections.'},
  {id:'soiltest',l:'Soil test done?',t:'yn'},
  {id:'spans',l:'Large column-free halls, long cantilevers or heavy loads?',t:'textarea'},
  {id:'snote',l:'Anything else for the structural design?',t:'textarea',ph:OPT.ph}]},
 {id:'con',title:'Construction',svc:['con'],intro:'How you would like it built.',qs:[
  {id:'model',l:'Contract type',t:'chips',o:['Turnkey (material + labour)','Labour contract only','Not sure — explain both']},
  {id:'quality',l:'Quality level',t:'chips',o:['Standard','Premium','Luxury']},
  {id:'walls',l:'Wall material',t:'chips',o:['Red brick','Solid concrete block','AAC block','Suggest'],ptx:['layout']},
  {id:'ownmat',l:'Will you supply any material yourself?',t:'text',ph:'e.g. steel and tiles'},
  {id:'brands',l:'Preferred brands (cement, steel, sanitary)',t:'textarea'},
  {id:'mdoor',l:'Main door',t:'chips',o:['Teak wood','Other wood','Steel / safety door','Suggest'],pt:['house','apt','reno']},
  {id:'windows',l:'Windows',t:'chips',o:['UPVC','Aluminium','Wood','Suggest'],ptx:['layout','ind']},
  {id:'floor',l:'Flooring',t:'multi',o:['Vitrified tiles','Marble','Granite','Wooden','Industrial (VDF / epoxy)','Suggest'],ptx:['layout']},
  {id:'mep',l:'Services you want',t:'multi',o:['3-phase power','AC','Inverter backup','Solar panels','Solar water heater','Borewell','Rainwater harvesting','CCTV','Video door phone','EV charging','Home automation','Piped gas provision','Fire fighting'],ptx:['layout']},
  {id:'tanks',l:'Sump / overhead tank capacity (if known)',t:'text',ph:'e.g. 10,000 L sump, 2,000 L tank',ptx:['layout']},
  {id:'updates',l:'Site updates you would like',t:'chips',o:['Daily photos','Weekly report','Only at stages']},
  {id:'cnote',l:'Anything else about construction?',t:'textarea',ph:OPT.ph}]},
 {id:'int',title:'Interiors',svc:['int'],intro:'Tell us about the interiors you want.',qs:[
  {id:'ibhk',l:'Size',t:'chips',o:['1 BHK','2 BHK','3 BHK','4 BHK','5 BHK +'],pt:['house','flat','reno']},
  {id:'iarea',l:'Area to be done',t:'text',ph:'e.g. 2,500 sq ft office floor',ptx:['house','flat','reno']},
  {id:'ihand',l:'Handover / ready date of the property',t:'month'},
  {id:'irooms',l:'Rooms that need interiors',t:'multi',o:['Living room','Dining','Kitchen','Master bedroom','Other bedrooms','Kids room','Pooja unit','Study / office','Foyer & shoe rack','Bathroom vanities','Balcony'],pt:['house','flat','reno']},
  {id:'ispaces',l:'Spaces that need interiors',t:'textarea',ph:'e.g. reception, 3 cabins, 40 workstations, conference room, pantry',ptx:['house','flat','reno']},
  {id:'istyle',l:'Interior style',t:'multi',o:['Modern','Minimal','Contemporary','Traditional Indian','Luxury','Scandinavian','Industrial','Suggest']},
  {id:'icolour',l:'Colours you like / avoid',t:'text',ph:'e.g. light and warm, no dark colours'},
  {id:'imat',l:'Finishes you like',t:'multi',o:['Laminate','Veneer','Acrylic / PU','Duco paint','Glass','Stone','Suggest']},
  {id:'ikitchen',l:'Kitchen layout',t:'chips',o:['L-shape','U-shape','Parallel','Straight','Island','Suggest'],pt:['house','flat','reno']},
  {id:'iwardrobe',l:'Wardrobes',t:'chips',o:['Sliding','Openable','Walk-in','Suggest'],pt:['house','flat','reno']},
  {id:'iceiling',l:'False ceiling',t:'chips',o:['Full area','Main areas only','None']},
  {id:'ifurn',l:'Loose furniture',t:'chips',o:['Design and supply','We will buy','Some of both']},
  {id:'ibudget',l:'Interior budget',t:'select',o:['Under ₹5 lakh','₹5–10 lakh','₹10–20 lakh','₹20–40 lakh','Above ₹40 lakh','Not decided yet']},
  {id:'iplan',l:'Floor plan of the property',t:'files',max:4,help:'PDF or photo — helps us give a quick estimate.'},
  {id:'inote',l:'Anything else about interiors?',t:'textarea',ph:OPT.ph}]},
 {id:'end',title:'Last step',svc:'all',qs:[
  {id:'contact',l:'Best way to reach you',t:'chips',o:['WhatsApp','Phone call','Email']},
  {id:'time',l:'Best time to call',t:'chips',o:['Morning','Afternoon','Evening','Weekends']},
  {id:'note',l:'Anything else we should know?',t:'textarea',ph:OPT.ph}]}
];
window.QN_BANK={svc:SVC,ptype:PT,sections:S};
function fits(x,pick,pt){
  if(x.svc&&x.svc!=='all'&&!x.svc.some(function(k){return pick.indexOf(k)>=0;}))return false;
  if(pt&&x.pt&&x.pt.indexOf(pt)<0)return false;
  if(pt&&x.ptx&&x.ptx.indexOf(pt)>=0)return false;
  return true;}
/* the sections and questions the client sees for the services and project type they picked, with the company's changes (hidden / added questions) */
window.qnPlan=function(svc,cfg,pt){cfg=cfg||{};var hide={};(cfg.hide||[]).forEach(function(k){hide[k]=1;});
  var pick=svc||[];pt=pt||'';
  return S.filter(function(s){return s.id==='start'||(pick.length&&fits(s,pick,pt));})
   .filter(function(s){return !hide['sec:'+s.id];})
   .map(function(s){var qs=s.qs.filter(function(q){return q.core||(!hide[q.id]&&fits(q,pick,pt));});
    (cfg.add||[]).forEach(function(c){if(c&&!c.off&&c.sec===s.id)qs.push({id:c.id,l:c.l,t:c.t,o:c.o||[],custom:1});});
    return {id:s.id,title:s.title,intro:s.intro||'',qs:qs};})
   .filter(function(s){return s.qs.length;});};
window.qnPtName=function(k){var p=PT.filter(function(x){return x[0]===k;})[0];return p?p[1]:'';};
})();
