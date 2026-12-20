import { useState } from 'react';
import { ScrollView, Text, View } from 'react-native';
import { alterna, Botao, Chip, s } from '../lib/ui';

const PASSOS = [
  'Verifiquei se tem plaquinha ou coleira com telefone',
  'Levei a uma clínica veterinária para checar microchip',
  'Perguntei a vizinhos e comerciantes da região',
  'Conferi a lista Procura-se do app',
  'Tirei fotos claras e anotei onde achei o animal',
  'Vi se ele precisa de atendimento urgente',
];

export default function Achei({ onProcura, onPedido }: { onProcura: () => void; onPedido: () => void }) {
  const [feitos, setFeitos] = useState<string[]>([]);
  return (
    <ScrollView style={s.tela} contentContainerStyle={s.pad}>
      <Text style={s.h}>Achei um animal</Text>
      <Text style={s.mut}>Antes de buscar lar, confirme que ele não tem dono.</Text>
      <View style={[s.card, { marginTop: 12 }]}>
        <View style={s.linha}>
          {PASSOS.map((p) => <Chip key={p} label={(feitos.includes(p) ? '✔ ' : '') + p} on={feitos.includes(p)} onPress={() => setFeitos(alterna(feitos, p))} />)}
        </View>
        <Text style={[s.mut, { marginTop: 6 }]}>
          {feitos.length}/{PASSOS.length} passos concluídos{feitos.length < PASSOS.length ? '. Recomendamos concluir todos.' : ''}
        </Text>
      </View>
      <Botao label="Ver Procura-se" onPress={onProcura} alt />
      <Botao label="Publicar pedido de lar" onPress={onPedido} />
    </ScrollView>
  );
}
