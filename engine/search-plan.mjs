// Server defaults for the signed-in editor. Never include the plan in page metadata or public scripts.
export const mapsListing = 'https://www.google.com/maps/place/VarahaCraft/@20.7353384,72.0886509,5z/data=!3m1!4b1!4m6!3m5!1s0x65993fee51e29b05:0xfe4ec711355b70e8!8m2!3d21.0680074!4d82.7525294!16s%2Fg%2F11z7km_rml?entry=ttu&g_ep=EgoyMDI2MTIwOS4wIKXMDSoASAFQAw%3D%3D';
export function keywordPlan(){
 const byPage={
 '/exhibitions/noida/':'custom exhibition booth designer Noida|Noida trade show booth fabrication|shell scheme graphics Noida',
 '/exhibitions/greater-noida/':'custom exhibition stalls Greater Noida|Greater Noida exhibition stand contractor|island booth design Greater Noida',
 '/exhibitions/bharat-mandapam/':'Pragati Maidan inline booth layout|Bharat Mandapam graphics installation',
 '/exhibitions/yashobhoomi/':'Yashobhoomi meeting stand design|Dwarka two side open exhibition booth',
 '/exhibitions/india-expo-mart/':'India Expo Mart equipment stall installation|IEML exhibition logistics checklist',
 '/exhibitions/biec/':'BIEC machine demonstration stall|Bangalore trade show stand layout',
 '/':'VarahaCraft Delhi NCR|creative design studio Delhi NCR|advertising agency Delhi NCR|branding and digital design studio India|3D advertising and exhibition design agency',
 '/exhibitions/':'exhibition stall design and fabrication in India|exhibition stall design company in India|custom exhibition stall fabricators|trade show booth design India|exhibition stand contractor India|turnkey exhibition stalls|3D exhibition stall designer|exhibition booth branding and installation|custom pavilion design|exhibition stall graphics printing|fabrication from approved 3D design|two side open exhibition stall design|modular vs custom exhibition stall',
 '/exhibitions/delhi-ncr/':'exhibition stall design and fabrication in Delhi NCR|exhibition stall fabricator in Delhi|exhibition stall designer in Noida|stall fabrication in Greater Noida|India Expo Mart stall contractor|exhibition stall design Gurugram|exhibition branding Delhi NCR|custom booth design New Delhi|exhibition stall kaise banwaye Delhi',
 '/exhibitions/mumbai/':'exhibition stall design and fabrication Mumbai|exhibition stall contractor Mumbai|Bombay Exhibition Centre stall fabrication|exhibition stall designer Goregaon|custom trade show booths Mumbai|exhibition stall branding Mumbai|3D exhibition stand design Mumbai',
 '/exhibitions/hyderabad/':'exhibition stall fabricators Hyderabad|HITEX exhibition stall designer|trade show booth design Hyderabad|stall branding and installation Hyderabad|custom exhibition stalls Hyderabad|exhibition stand contractor Hyderabad|3D stall design Hyderabad',
 '/exhibitions/bengaluru/':'exhibition stall design Bengaluru|exhibition stall fabrication Bangalore|BIEC exhibition stall contractor|custom booth design Bangalore|exhibition branding Bengaluru|exhibition stall installation Bangalore|3D stall designer Bengaluru',
 '/exhibitions/stall-cost-guide/':'exhibition stall design cost in India|exhibition stall fabrication cost per square metre|6x4 exhibition stall quotation|exhibition stall cost breakdown|stall fabrication quotation checklist|exhibition stall banwane ka kharcha|24 sqm booth cost factors|exhibition branding vs fabrication cost',
 '/services/website-design/':'website design and development in India|website design company Delhi NCR|business website design Noida|responsive website development|custom website with admin panel|ecommerce website design India|SEO friendly website development|landing page design for lead generation|website redesign agency|3D interactive website design',
 '/services/ugc-video-ads/':'UGC video ads India|UGC video production agency Delhi NCR|UGC content creation for brands|product demo video for Instagram Reels|UGC ads for Meta campaigns|short form video production India|skincare UGC videos|UGC product ad script|creator style video ads|UGC video cost India',
 '/services/3d-product-advertising/':'3D CGI advertising agency India|3D product animation Delhi NCR|product visualization services India|CGI ad film production|3D product rendering studio|photorealistic product renders|CGI perfume commercial|industrial product animation|3D product launch video|CGI and VFX ads',
 '/services/brand-identity-design/':'brand identity design India|logo design company Delhi NCR|branding agency Noida|corporate identity design|brand guidelines design|packaging and logo design|visual identity studio|brand strategy and naming',
 '/services/graphic-design/':'graphic design services Delhi NCR|graphic design agency India|social media creative design|exhibition poster design|brochure and catalogue design|packaging artwork design|digital campaign graphics|exhibition wall panel design',
 '/services/motion-graphics/':'motion graphics studio India|animated explainer videos Delhi NCR|logo animation services|2D motion graphics ads|3D motion graphics|exhibition LED screen video|animated brand films|product animation for social media',
 '/services/print-and-installation/':'large format printing Delhi NCR|exhibition graphics printing and installation|vinyl branding and installation|shopfront signage design|exhibition panel printing|outdoor advertising installation|wall graphics printing|stall branding for existing structure'
 };
 return Object.fromEntries(Object.entries(byPage).map(([path,terms])=>[path,terms.split('|').join('\n')]));
}
export function googleLink(value,review=false){
 if(value==='')return true;
 if(typeof value!=='string'||value.length>1500||/[\\<>"\s]/.test(value))return false;
 try{
  const {hostname:h,pathname:p,protocol,port,username,password}=new URL(value);
  if(protocol!=='https:'||port||username||password||p.length<2)return false;
  return h==='maps.app.goo.gl'||h==='g.page'||h==='share.google'||h==='maps.google.com'||
   (review&&h==='search.google.com'&&p.startsWith('/local/writereview'))||
   (/^(www\.)?google\.(com|co\.in)$/.test(h)&&p.startsWith('/maps/'));
 }catch{return false}
}
