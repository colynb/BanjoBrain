import Ionicons from '@expo/vector-icons/Ionicons';
import { Platform, Pressable, Text, View, StyleSheet } from 'react-native';
import { useBanjoAudio } from './use-banjo-audio';
import { noteForString } from './banjo-notes';
import Svg, { Circle, Line, Path, Rect, Text as SvgText } from 'react-native-svg';
import type { Voicing } from './lessons';
type FretboardProps = {
  voicing: Voicing; compact?: boolean; compactAudio?: boolean; hideName?: boolean; onStringPress?: (string: number) => void; disabled?: boolean;
};
export function Fretboard(props: FretboardProps) {
  // New voices for a new chord: never expose the previous chord's loaded audio
  // while replacement assets are still being prepared.
  return <SoundingFretboard key={props.voicing.id} {...props} />;
}
function SoundingFretboard({ voicing, compact = false, compactAudio = false, hideName = false, onStringPress, disabled = false }: FretboardProps) {
  const sounds = useBanjoAudio(voicing);
  function tapString(string: number) {
    if (disabled) return;
    sounds.playString(string);
    onStringPress?.(string);
  }
  const nut = 50, step = 32;
  const y = (string: number) => 12 + string * 24;
  const labels = ['g', 'D', 'G', 'B', 'D'];
  const rows = voicing.frets.map((fret, index) => ({ string: 5-index, fret, label: labels[index] }));
  const description = `${voicing.name}. Strings top to bottom 1 through 5. ` + rows.slice().reverse().map(row =>
    `String ${row.string}: ${row.fret === null ? 'do not play' : row.fret === 0 ? 'open' : `fret ${row.fret}`}`).join('. ') +
    `. Sounding notes, strings 4 through 1: ${voicing.notes.join(', ')}. Root ${voicing.root} on string 3. Fifth string starts at fret 5.`;
  const barre = voicing.frets[1];
  return <View style={styles.container}>
    {!hideName && !compact && <Text style={styles.title}>{voicing.name}</Text>}
    <Svg width="100%" style={{aspectRatio:320/174}} viewBox="0 0 320 174" accessible={Platform.OS === 'web' ? undefined : true} accessibilityRole="image" accessibilityLabel={description}>
      {/* The short fifth string has no neck beneath it before physical fret 5. */}
      <Path d={`M ${nut} ${y(1)-12} H ${nut+8*step} V ${y(5)+12} H ${nut+5*step} V ${y(4)+12} H ${nut} Z`}
        fill="#EAE1CF" stroke="#142F38" strokeWidth={1.5} strokeLinejoin="round" />
      {Array.from({ length: 9 }, (_, fret) => <Line key={`f${fret}`} x1={nut+fret*step} x2={nut+fret*step} y1={y(1)-12} y2={y(fret >= 5 ? 5 : 4)+12} stroke="#92978D" strokeWidth={fret ? 1 : 3} />)}
      {Array.from({ length: 8 }, (_, index) => <SvgText fontFamily={Platform.OS === 'ios' ? 'Helvetica' : 'sans-serif'} key={`n${index}`} x={nut+(index+.5)*step} y={21} textAnchor="middle" fontSize={12} fill="#142F38">{index+1}</SvgText>)}
      {rows.map(row => <Line key={`s${row.string}`} x1={nut+(row.string===5 ? 5*step : 0)} x2={nut+8*step} y1={y(row.string)} y2={y(row.string)} stroke="#183A3D" strokeWidth={2} />)}
      {barre !== null && barre > 0 && voicing.frets.slice(1).every(fret => fret===barre) && <Rect x={nut+(barre-.5)*step-4} y={y(1)-5} width={8} height={y(4)-y(1)+10} rx={4} fill="#A83F22" />}
      {rows.map(row => <SvgText fontFamily={Platform.OS === 'ios' ? 'Helvetica' : 'sans-serif'} key={`label${row.string}`} x={0} y={y(row.string)+5} fontSize={14} fill="#142F38">{row.string}</SvgText>)}
      {rows.map(row => row.fret === null ? <SvgText fontFamily={Platform.OS === 'ios' ? 'Helvetica' : 'sans-serif'} key={`omit${row.string}`} x={nut+5*step} y={y(row.string)+5} textAnchor="middle" fontSize={16} fill="#A83F22">×</SvgText> :
        <Circle key={`p${row.string}`} cx={row.fret===0 ? nut-12 : nut+(row.fret-.5)*step} cy={y(row.string)} r={7} stroke={row.string===3 ? '#395A44' : '#183A3D'} strokeWidth={2} fill={row.string===3 ? '#395A44' : '#F7F1E5'} />)}
      {voicing.notes.map((note,index) => <SvgText fontFamily={Platform.OS === 'ios' ? 'Helvetica' : 'sans-serif'} key={`pitch${index}`} x={18} y={y(4-index)+5} fontSize={12} fill="#142F38">{note.replace(/-?\d+$/, '')}</SvgText>)}
      <SvgText fontFamily={Platform.OS === 'ios' ? 'Helvetica' : 'sans-serif'} x={18} y={y(5)+5} fontSize={10} fill="#142F38">omit</SvgText>
      <SvgText fontFamily={Platform.OS === 'ios' ? 'Helvetica' : 'sans-serif'} x={50} y={163} fontSize={12} fill="#142F38">nut</SvgText>
      <SvgText fontFamily={Platform.OS === 'ios' ? 'Helvetica' : 'sans-serif'} x={210} y={163} textAnchor="middle" fontSize={12} fill="#142F38">5th starts at fret 5</SvgText>
      {[1,2,3,4].map(string => <Rect key={`tap${string}`} x={44} y={y(string)-12} width={270} height={24} fill="transparent"
        {...(Platform.OS === 'web' ? { onClick: () => tapString(string) } : { onPress: () => tapString(string) })} />)}
    </Svg>
    {!compactAudio && <View style={styles.audioRow}>
      {[1,2,3,4].map(string => <View key={string} style={styles.noteControl}>
        <Pressable accessibilityRole="button"
          accessibilityLabel={onStringPress ? `Choose string ${string} and hear its note` : `Play string ${string}, ${noteForString(voicing,string)}`}
          accessibilityState={{disabled}} disabled={disabled} onPress={() => tapString(string)}
          style={({pressed}) => [styles.stringButton,string===3 && styles.rootButton,(disabled || pressed) && {opacity:.5}]}>
          <Text style={styles.noteText}>{hideName ? string : noteForString(voicing,string)?.replace(/-?\d+$/, '')}</Text>
        </Pressable>
        <Text style={styles.stringLabel}>String {string}</Text>
      </View>)}
    </View>}
    <Pressable accessibilityRole="button" accessibilityLabel="Hear all four played strings together" accessibilityState={{disabled}}
      disabled={disabled} onPress={sounds.playChord} style={({pressed}) => [styles.listen,(disabled || pressed) && {opacity:.5}]}>
      <Ionicons name="volume-high" size={25} color="#A83F22" /><Text style={styles.audioText}>Hear chord</Text>
    </Pressable>
    {!!sounds.message && <Text accessibilityLiveRegion="polite" style={styles.body}>{sounds.message}</Text>}
    {!compact && <Text style={styles.body}>Frets (strings 5 → 1): {voicing.frets.map(fret => fret === null ? '×' : fret).join('–')}</Text>}
    {!compact && <Text style={styles.body}>{voicing.fingering}</Text>}
  </View>;
}
const styles=StyleSheet.create({
  container:{gap:12}, title:{fontSize:18,fontWeight:'600',color:'#183A3D'},
  audioRow:{flexDirection:'row',justifyContent:'space-between',gap:10}, noteControl:{flex:1,alignItems:'center',gap:7},
  stringButton:{width:'100%',maxWidth:62,aspectRatio:1,borderRadius:50,backgroundColor:'#142F38',justifyContent:'center',alignItems:'center',minHeight:48,minWidth:44},
  rootButton:{backgroundColor:'#395A44'}, noteText:{fontSize:27,fontWeight:'700',color:'#FFFFFF'}, stringLabel:{fontSize:12,color:'#4E625A',fontWeight:'600'},
  listen:{minHeight:52,paddingHorizontal:24,borderWidth:1.5,borderColor:'#A83F22',borderRadius:30,alignSelf:'center',flexDirection:'row',gap:10,alignItems:'center',justifyContent:'center'},
  audioText:{fontSize:17,color:'#A83F22',fontWeight:'700'}, body:{fontSize:15,lineHeight:22,color:'#273D42'},
});
