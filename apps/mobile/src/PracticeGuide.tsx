import { Image, StyleSheet, Text, View } from 'react-native';

export function PracticeGuide({ text }: { text: string }) {
  return <View style={styles.row}>
    <Image source={require('../assets/mascot-guide.png')} style={styles.mascot} resizeMode="contain" accessible={false} />
    <View style={styles.bubble}><Text style={styles.text}>{text}</Text></View>
  </View>;
}
const styles = StyleSheet.create({
  row:{flexDirection:'row',alignItems:'center',gap:12},
  mascot:{width:116,height:112},bubble:{flex:1,backgroundColor:'#D6E3E7',padding:16,borderRadius:22},
  text:{fontSize:16,lineHeight:22,fontWeight:'600',color:'#142F38'},
});
