/* BuildMitr — client questionnaire: the question list.
   Used by the public form (q.html) and by the app (qn.js) to show answers.
   Each section shows when the client picked one of its services (svc), or always (svc:'all').
   Question ids never change once in use: answers are saved under them. */
(function(){
var SVC=[['arch','Architecture','Plans, elevations, 3D views and approval drawings'],
  ['str','Structural design','Column, beam, slab and footing design'],
  ['con','Construction','Building the house — turnkey or labour contract'],
  ['int','Interiors','Kitchen, wardrobes, furniture, false ceiling and décor']];
var FACING=['North','South','East','West','North-East','North-West','South-East','South-West','Not sure'];
var S=[
 {id:'start',title:'About you',svc:'all',intro:'A few details so we can reach you.',qs:[
  {id:'name',l:'Your full name',t:'text',req:1,core:1,ph:'e.g. Ravi Kumar'},
  {id:'phone',l:'Mobile / WhatsApp number',t:'phone',req:1,core:1,ph:'10-digit mobile number'},
  {id:'email',l:'Email',t:'email',ph:'name@example.com'},
  {id:'city',l:'City / area where you live now',t:'text',ph:'e.g. JP Nagar, Bangalore'},
  {id:'svc',l:'What do you need?',t:'svc',req:1,core:1,help:'Pick one or more. Only the questions for what you pick will be shown.'}]},
 {id:'family',title:'Your family',svc:'all',intro:'This helps us plan rooms that fit how you live.',qs:[
  {id:'members',l:'People who will live in the house',t:'chips',o:['1–2','3–4','5–6','7 or more']},
  {id:'elders',l:'Elderly members or anyone with mobility needs?',t:'yn',help:'We can plan a ground-floor bedroom, ramps or a lift.'},
  {id:'kids',l:'Children at home?',t:'yn'},
  {id:'wfh',l:'Anyone working from home?',t:'yn'},
  {id:'guests',l:'Guests who stay over',t:'chips',o:['Rarely','A few times a year','Often']},
  {id:'use',l:'The house is for',t:'chips',o:['Own use','Own use + rental floors','Rental / investment']},
  {id:'decide',l:'Who will take the final decisions?',t:'text',ph:'e.g. Me and my wife'},
  {id:'future',l:'Plans for the next 10–15 years',t:'textarea',ph:'e.g. parents moving in, children\'s rooms, adding a floor later'}]},
 {id:'site',title:'Your site',svc:'all',intro:'Share where the plot is and its size. Photos help a lot.',qs:[
  {id:'loc',l:'Site location',t:'location',help:'Standing on the plot? Tap "Use my current location". Otherwise paste a Google Maps link.'},
  {id:'addr',l:'Plot address / survey or plot number',t:'textarea'},
  {id:'dims',l:'Plot dimensions',t:'dims',help:'In feet. For a regular plot, front and one side are enough.'},
  {id:'facing',l:'Plot facing (road side)',t:'select',o:FACING},
  {id:'corner',l:'Corner plot?',t:'yn'},
  {id:'road',l:'Road width(s) in front',t:'text',ph:'e.g. 30 ft'},
  {id:'level',l:'Plot level compared to the road',t:'chips',o:['Higher','Same','Lower','Not sure']},
  {id:'soil',l:'Soil type',t:'select',o:['Hard murrum','Red soil','Black cotton soil','Rock','Filled-up soil','Not known']},
  {id:'existing',l:'Existing building on the plot?',t:'chips',o:['Empty plot','Old house to demolish','Building to extend / renovate']},
  {id:'utilities',l:'Available at the site',t:'multi',o:['Municipal water','Borewell','Electricity','Underground drainage','None yet']},
  {id:'auth',l:'Approving authority',t:'select',o:['BBMP','BDA','BMRDA','GHMC','HMDA','DTCP','Gram panchayat','Other','Not sure']},
  {id:'sitepics',l:'Photos of the site',t:'files',img:1,max:8,help:'Front view, road and neighbours.'},
  {id:'docs',l:'Documents (optional)',t:'files',max:6,help:'Sale deed, khata / patta, survey sketch or an old plan. PDF or photo.'}]},
 {id:'budget',title:'Budget & timeline',svc:'all',qs:[
  {id:'budget',l:'Total budget',t:'select',o:['Under ₹25 lakh','₹25–50 lakh','₹50 lakh – ₹1 crore','₹1–2 crore','Above ₹2 crore','Not decided yet']},
  {id:'flex',l:'Is the budget',t:'chips',o:['Fixed','A little flexible','Flexible for the right design']},
  {id:'start',l:'When would you like to start?',t:'chips',o:['Immediately','In 1–3 months','In 3–6 months','After 6 months','Just exploring']},
  {id:'movein',l:'Target move-in date',t:'month'},
  {id:'muhurtham',l:'Any important date (bhoomi pooja, gruhapravesam)?',t:'date'},
  {id:'loan',l:'Taking a home loan?',t:'yn'},
  {id:'refs',l:'Reference images you like',t:'files',img:1,max:10,help:'Screenshots from Instagram, Pinterest or photos of houses you like.'},
  {id:'reflinks',l:'Links to designs you like',t:'textarea',ph:'Instagram / Pinterest / YouTube links, one per line'}]},
 {id:'arch',title:'Architecture & planning',svc:['arch','con'],intro:'Tell us about the house you have in mind.',qs:[
  {id:'floors',l:'Number of floors',t:'chips',o:['Ground only','G+1','G+2','G+3','G+3 and above']},
  {id:'stilt',l:'Stilt parking on the ground floor?',t:'yn'},
  {id:'cars',l:'Parking needed',t:'chips',o:['1 car','2 cars','3+ cars','Two-wheelers only']},
  {id:'bhk',l:'Bedrooms',t:'chips',o:['1','2','3','4','5 or more']},
  {id:'toilets',l:'Attached toilet for every bedroom?',t:'yn'},
  {id:'rooms',l:'Spaces you want',t:'multi',o:['Pooja room','Home office / study','Guest room on ground floor','Family lounge / TV room','Home theatre','Gym','Store room','Utility / wash area','Servant / driver room','Double-height living','Courtyard','Balconies / sit-outs','Terrace garden','Party area on terrace']},
  {id:'kitchen',l:'Kitchen',t:'chips',o:['Open to dining','Closed','Semi-open','Kitchen + separate wet kitchen']},
  {id:'lift',l:'Lift',t:'chips',o:['Needed now','Space for later','Not needed']},
  {id:'rental',l:'Rental units needed?',t:'text',ph:'e.g. 2 × 1BHK on first floor'},
  {id:'vastu',l:'Vastu',t:'chips',o:['Strictly','Where possible','Not needed']},
  {id:'style',l:'Elevation style',t:'multi',o:['Modern','Contemporary','Minimal','Traditional','Kerala style','Colonial','Not sure — suggest']},
  {id:'roof',l:'Roof',t:'chips',o:['Flat RCC','Sloped','Partly sloped','Not sure']},
  {id:'finish',l:'Exterior finishes you like',t:'multi',o:['Paint','Texture','Stone cladding','Wood / HPL cladding','Glass','Exposed brick']},
  {id:'light',l:'Most important for you',t:'multi',o:['Natural light','Cross ventilation','Privacy from road','Garden / greenery','Low maintenance','Energy saving']},
  {id:'archnote',l:'Anything else about the design?',t:'textarea'}]},
 {id:'str',title:'Structural design',svc:['str'],intro:'For structural design of your building.',qs:[
  {id:'sfloors',l:'Number of floors to design for',t:'chips',o:['G+1','G+2','G+3','G+4 and above','With cellar / basement']},
  {id:'sfuture',l:'Floors you may add later',t:'text',ph:'e.g. one more floor after 5 years'},
  {id:'stype',l:'Building type',t:'chips',o:['Independent house','Apartment','Commercial','Mixed use']},
  {id:'archdwg',l:'Architectural drawings ready?',t:'chips',o:['Yes — final','Draft only','Not yet']},
  {id:'dwgs',l:'Upload architectural drawings',t:'files',max:6,help:'PDF or photos of the floor plans and sections.'},
  {id:'soiltest',l:'Soil test done?',t:'yn'},
  {id:'spans',l:'Large column-free halls or long cantilevers?',t:'textarea'},
  {id:'snote',l:'Anything else for the structural design?',t:'textarea'}]},
 {id:'con',title:'Construction',svc:['con'],intro:'How you would like your house built.',qs:[
  {id:'model',l:'Contract type',t:'chips',o:['Turnkey (material + labour)','Labour contract only','Not sure — explain both']},
  {id:'quality',l:'Quality level',t:'chips',o:['Standard','Premium','Luxury']},
  {id:'walls',l:'Wall material',t:'chips',o:['Red brick','Solid concrete block','AAC block','Suggest']},
  {id:'ownmat',l:'Will you supply any material yourself?',t:'text',ph:'e.g. steel and tiles'},
  {id:'brands',l:'Preferred brands (cement, steel, sanitary)',t:'textarea'},
  {id:'mdoor',l:'Main door',t:'chips',o:['Teak wood','Other wood','Steel / safety door','Suggest']},
  {id:'windows',l:'Windows',t:'chips',o:['UPVC','Aluminium','Wood','Suggest']},
  {id:'floor',l:'Flooring',t:'multi',o:['Vitrified tiles','Marble','Granite','Wooden','Suggest']},
  {id:'mep',l:'Services you want',t:'multi',o:['3-phase power','AC in bedrooms','Inverter backup','Solar panels','Solar water heater','Borewell','Rainwater harvesting','CCTV','Video door phone','EV charging','Home automation','Piped gas provision']},
  {id:'tanks',l:'Sump / overhead tank capacity (if known)',t:'text',ph:'e.g. 10,000 L sump, 2,000 L tank'},
  {id:'updates',l:'Site updates you would like',t:'chips',o:['Daily photos','Weekly report','Only at stages']},
  {id:'cnote',l:'Anything else about construction?',t:'textarea'}]},
 {id:'int',title:'Interiors',svc:['int'],intro:'Tell us about the interiors you want.',qs:[
  {id:'itype',l:'Property',t:'chips',o:['New house','Existing house','Apartment','Villa','Office / shop']},
  {id:'ibhk',l:'Size',t:'chips',o:['1 BHK','2 BHK','3 BHK','4 BHK','5 BHK +']},
  {id:'ihand',l:'Handover / ready date of the property',t:'month'},
  {id:'irooms',l:'Rooms that need interiors',t:'multi',o:['Living room','Dining','Kitchen','Master bedroom','Other bedrooms','Kids room','Pooja unit','Study / office','Foyer & shoe rack','Bathroom vanities','Balcony']},
  {id:'istyle',l:'Interior style',t:'multi',o:['Modern','Minimal','Contemporary','Traditional Indian','Luxury','Scandinavian','Industrial','Suggest']},
  {id:'icolour',l:'Colours you like / avoid',t:'text',ph:'e.g. light and warm, no dark colours'},
  {id:'imat',l:'Finishes you like',t:'multi',o:['Laminate','Veneer','Acrylic / PU','Duco paint','Glass','Stone','Suggest']},
  {id:'ikitchen',l:'Kitchen layout',t:'chips',o:['L-shape','U-shape','Parallel','Straight','Island','Suggest']},
  {id:'iwardrobe',l:'Wardrobes',t:'chips',o:['Sliding','Openable','Walk-in','Suggest']},
  {id:'iceiling',l:'False ceiling',t:'chips',o:['Full house','Living & dining only','None']},
  {id:'ifurn',l:'Loose furniture (sofa, bed, dining)',t:'chips',o:['Design and supply','We will buy','Some of both']},
  {id:'ibudget',l:'Interior budget',t:'select',o:['Under ₹5 lakh','₹5–10 lakh','₹10–20 lakh','₹20–40 lakh','Above ₹40 lakh','Not decided yet']},
  {id:'iplan',l:'Floor plan of the property',t:'files',max:4,help:'PDF or photo — helps us give a quick estimate.'},
  {id:'inote',l:'Anything else about interiors?',t:'textarea'}]},
 {id:'end',title:'Last step',svc:'all',qs:[
  {id:'contact',l:'Best way to reach you',t:'chips',o:['WhatsApp','Phone call','Email']},
  {id:'time',l:'Best time to call',t:'chips',o:['Morning','Afternoon','Evening','Weekends']},
  {id:'note',l:'Anything else we should know?',t:'textarea'}]}
];
window.QN_BANK={svc:SVC,sections:S};
/* sections and questions the client will see for the services they picked, with the company's changes (hidden / added questions) */
window.qnPlan=function(svc,cfg){cfg=cfg||{};var hide={};(cfg.hide||[]).forEach(function(k){hide[k]=1;});
  var pick=svc||[];return S.filter(function(s){return s.svc==='all'||s.svc.some(function(k){return pick.indexOf(k)>=0;});})
   .filter(function(s){return !hide['sec:'+s.id];})
   .map(function(s){var qs=s.qs.filter(function(q){return q.core||!hide[q.id];});
    (cfg.add||[]).forEach(function(c){if(c&&!c.off&&c.sec===s.id)qs.push({id:c.id,l:c.l,t:c.t,o:c.o||[],custom:1});});
    return {id:s.id,title:s.title,intro:s.intro||'',qs:qs};})
   .filter(function(s){return s.qs.length;});};
})();
