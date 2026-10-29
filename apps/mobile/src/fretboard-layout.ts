export const continuousBoardWidth=900;
export function fretWireX(fret:number,minFret=0,maxFret=12,width=continuousBoardWidth){return 50+(width-62)*(2**(-minFret/12)-2**(-fret/12))/(2**(-minFret/12)-2**(-maxFret/12));}
export function revealFretOffset(point:number,viewport:number,offset:number,width=continuousBoardWidth){if(viewport<=0||point>=offset+28&&point<=offset+viewport-28)return offset;return Math.max(0,Math.min(width-viewport,point-viewport/2));}
