function luminance(hex) {
  const values = hex.slice(1).match(/../g).map(pair => {
    const n = parseInt(pair,16)/255;
    return n <= .04045 ? n/12.92 : ((n+.055)/1.055)**2.4;
  });
  return .2126*values[0]+.7152*values[1]+.0722*values[2];
}
function contrast(a,b) {
  const x=luminance(a)+.05, y=luminance(b)+.05;
  return Math.max(x/y,y/x);
}
function ink(bg) {
  return luminance(bg)>.179 ? '#000000' : '#ffffff';
}
function mix(a,b,amount) {
  return '#'+[1,3,5].map(i=>Math.round(parseInt(a.slice(i,i+2),16)*(1-amount)+parseInt(b.slice(i,i+2),16)*amount).toString(16).padStart(2,'0')).join('');
}
function makeTheme([frame,bar,field,text,accent,secondary]) {
  const line=mix(bar,accent,.38);
  const tint=n=>{const c=mix(bar,accent,n);return contrast(c,text)>=4.5?c:bar;};
  const picked=ink(accent);
  const colors={
    frame, frame_inactive:frame,tab_background_text:text,tab_selected:tint(.17),tab_text:text,
    tab_line:accent,tab_loading:secondary,toolbar:bar,toolbar_text:text,
    toolbar_field:field,toolbar_field_text:text,toolbar_field_border:line,
    toolbar_field_focus:field,toolbar_field_text_focus:text,toolbar_field_border_focus:accent,
    toolbar_field_highlight:accent,toolbar_field_highlight_text:picked,
    toolbar_top_separator:bar,toolbar_bottom_separator:line,toolbar_vertical_separator:line,
    icons:text,icons_attention:secondary,button_background_hover:tint(.23),
    button_background_active:tint(.32),popup:tint(.045),popup_text:text,popup_border:line,
    popup_highlight:accent,popup_highlight_text:picked,
    sidebar:frame,sidebar_text:text,sidebar_border:line,sidebar_highlight:accent,
    sidebar_highlight_text:picked,ntp_background:frame,ntp_text:text

  };
  return {colors,properties:{color_scheme:luminance(bar)<.179?'dark':'light',content_color_scheme:'auto'}};
}
const presets = [
 ['Tokyo Night','1a1b26 24283b 16161e c0caf5 7aa2f7 9ece6a'],
 ['Catppuccin Latte','d7d8dc eff1f5 f8f9fb 4c4f69 1e66f5 8839ef'],
 ['Gruvbox','1d2021 32302f 282828 ebdbb2 fabd2f b8bb26'],
 ['Nord','2e3440 3b4252 242933 eceff4 88c0d0 a3be8c'],
 ['OLED','000000 101010 000000 f2f2f2 60f7cc b899ff'],
 ['Rosé Pine','191724 26233a 1f1d2e e0def4 eb6f92 f6c177']
].map(([name,hex],i)=>({id:String(i),name,colors:hex.split(' ').map(c=>'#'+c)}));
const initial={active:'0',custom:[],pixels:true};
const list=s=>presets.concat(s.custom);
const current=s=>list(s).find(p=>p.id===s.active)||presets[0];
async function apply(s){
  const t=makeTheme(current(s).colors);
  if(s.pixels){
    t.images={additional_backgrounds:['pixels.svg']};
    t.properties.additional_backgrounds_alignment=['left top'];
    t.properties.additional_backgrounds_tiling=['repeat-x'];
  }
  await browser.theme.update(t);
}
