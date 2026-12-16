// Colour fields are sampled by row and column, never by bookmark identity.
const keyThemes=[
 ['Rainbow','ff808f ffaf6a ffe483 92ee99 58e4ed 82aeff c399ff ff8adc','sweep'],
 ['Fade','d2f3ff 8cdcff 84aeff 8d8ffa 675bc9','diagonal'],
 ['Aurora','7765ee 68a8ff 55e2cb b3fc97 59e7c7','wave'],
 ['Sunset','ffdf92 ffaa65 ff7589 da70ce 8469de','vertical'],
 ['Sakura','fff0e3 ffceda ff90b5 f69dbf ffddeb','blossom'],
 ['Cyberpunk','ffed54 ffee62 282638 35304c 42ebfa 5cf3f6','stripe'],
 ['Glacier','e2f6ff b9e9ff 94cced 9bb6df bfcffc','wave'],
 ['Lava','44172b 9e223b f64945 ff823b ffea85','radial'],
 ['Matcha','354b3c 628157 b6d28a e4efbe f7f4dd','diagonal'],
 ['Graphite','292d39 41495b 636e81 454b5c 272a35','radial']
].map(([name,colors,pattern])=>({name,colors:colors.split(' ').map(c=>'#'+c),pattern}));

const solidTheme={name:'Solid',pattern:'solid',colors:['#7aa2f7']};
keyThemes.push(solidTheme);
