const profiles={
  "/": "Gravity",
  "/studio/": "Wireframe",
  "/work/": "Mosaic",
  "/contact/": "Ripple",
  "/about-us/": "Orbit",
  "/exhibitions/": "Blueprint",
  "/services/": "Cascade",
  "/exhibitions/delhi-ncr/": "Arch",
  "/exhibitions/mumbai/": "Wave",
  "/exhibitions/hyderabad/": "Diamond",
  "/exhibitions/bengaluru/": "Grid",
  "/exhibitions/stall-cost-guide/": "Measure",
  "/services/brand-identity-design/": "Stamp",
  "/services/graphic-design/": "Stripes",
  "/services/website-design/": "Window",
  "/services/3d-product-advertising/": "Spin",
  "/services/motion-graphics/": "Elastic",
  "/services/print-and-installation/": "Print",
  "/services/ugc-video-ads/": "Portrait",
  "/work/aurum-noir/": "Spotlight",
  "/work/nigra/": "Fold",
  "/work/luxotic/": "Cinema",
  "/work/orbital-forms/": "Eclipse",
  "/work/golden-glow/": "Sunrise",
  "/work/disrupt-series/": "Slash",
  "/work/bollywood-aero-city-farms/": "Curtain",
  "/work/noir-packaging/": "Unbox",
  "/work/midnight-billboard/": "Billboard",
  "/work/expo-maker/": "Assemble",
  "/work/studio-showreel/": "Iris",
  "/work/skyline-aero-homes/": "Rise",
  "/work/golden-glow-edits/": "Shutter",
  "/work/greenzone-nature/": "Leaf",
  "/work/golden-chamber/": "Vault"
};
export const presets=['Default','Off',...Object.values(profiles)];
export function pageMotion(path,requested){
 if(requested&&requested!=='Default'&&presets.includes(requested))return requested;
 return profiles[path]||'Curtain';
}
