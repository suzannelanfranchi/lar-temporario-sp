import { Pressable, Text, StyleSheet, View } from 'react-native';

export const TIPOS = ['Cachorro', 'Gato'];
export const PORTES = ['Pequeno', 'Médio', 'Grande'];
export const SEXOS = ['Macho', 'Fêmea'];
export const AJUDAS = ['Ração', 'Caminha', 'Papinha', 'Dinheiro (Pix)'];
export const cor = { pri: '#1f7a8c', bg: '#f2f6f7', ink: '#1b2a36', mut: '#5d6f7b', line: '#dbe4e8', acc: '#f5b82e' };

export const alterna = (lista: string[], v: string) =>
  lista.includes(v) ? lista.filter((x) => x !== v) : [...lista, v];

export function Chip({ label, on, onPress }: { label: string; on: boolean; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} style={[s.chip, on && s.chipOn]} accessibilityRole="button" accessibilityState={{ selected: on }}>
      <Text style={[s.chipTxt, on && { color: '#fff' }]}>{label}</Text>
    </Pressable>
  );
}

export function Botao({ label, onPress, alt, disabled }: { label: string; onPress: () => void; alt?: boolean; disabled?: boolean }) {
  return (
    <Pressable onPress={onPress} disabled={disabled} style={[s.btn, alt && s.btnAlt, disabled && { opacity: 0.5 }]}>
      <Text style={[s.btnTxt, alt && { color: cor.pri }]}>{label}</Text>
    </Pressable>
  );
}

export const s = StyleSheet.create({
  chip: { borderWidth: 1.5, borderColor: cor.line, backgroundColor: '#fff', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 99, marginRight: 8, marginBottom: 8 },
  chipOn: { backgroundColor: cor.pri, borderColor: cor.pri },
  chipTxt: { fontWeight: '600', color: cor.ink },
  btn: { backgroundColor: cor.pri, padding: 13, borderRadius: 10, alignItems: 'center', marginTop: 12 },
  btnAlt: { backgroundColor: 'transparent', borderWidth: 1.5, borderColor: cor.pri },
  btnTxt: { color: '#fff', fontWeight: '800', fontSize: 16 },
  tela: { flex: 1, backgroundColor: cor.bg },
  pad: { padding: 16 },
  card: { backgroundColor: '#fff', borderWidth: 1, borderColor: cor.line, borderRadius: 14, padding: 14, marginBottom: 10 },
  label: { fontWeight: '600', marginTop: 12, marginBottom: 4, color: cor.ink },
  input: { borderWidth: 1, borderColor: cor.line, borderRadius: 10, padding: 11, backgroundColor: '#fff', fontSize: 16 },
  h: { fontSize: 22, fontWeight: '800', color: cor.ink },
  mut: { color: cor.mut },
  linha: { flexDirection: 'row', flexWrap: 'wrap' },
});

export const NAO_ACEITA = ['Animal doente ou ferido', 'Filhote', 'Idoso', 'Não castrado', 'Agressivo'];
export const DURACOES = [{ d: 15, l: 'Até 15 dias' }, { d: 30, l: 'Até 30 dias' }, { d: 60, l: 'Até 60 dias' }, { d: 0, l: 'Até a adoção' }];
export const IDADES = ['Filhote', 'Adulto', 'Idoso'];
export const SIM_NAO = ['Sim', 'Não', 'Não sei'];
export const SAUDE = ['Saudável', 'Doente ou ferido', 'Não sei'];
export const rotuloDuracao = (d: number) => DURACOES.find((x) => x.d === d)?.l ?? `Até ${d} dias`;

type GrupoProps = { titulo: string; ops: string[]; val: string[]; set: (v: string[]) => void };
export function Grupo({ titulo, ops, val, set }: GrupoProps) {
  return (
    <>
      <Text style={s.label}>{titulo}</Text>
      <View style={s.linha}>{ops.map((o) => <Chip key={o} label={o} on={val.includes(o)} onPress={() => set(alterna(val, o))} />)}</View>
    </>
  );
}
export function Unico({ titulo, ops, val, set }: { titulo: string; ops: string[]; val: string; set: (v: string) => void }) {
  return (
    <>
      <Text style={s.label}>{titulo}</Text>
      <View style={s.linha}>{ops.map((o) => <Chip key={o} label={o} on={val === o} onPress={() => set(o)} />)}</View>
    </>
  );
}
