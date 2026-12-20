import { useState } from 'react';
import { View } from 'react-native';
import { Chip, s } from '../lib/ui';
import Pedidos from './Pedidos';
import Procura from './Procura';
import Achei from './Achei';

type Sub = 'lista' | 'procura' | 'achei';
const ABAS: [Sub, string][] = [['lista', 'Pedidos de lar'], ['procura', 'Procura-se'], ['achei', 'Achei um animal']];

export default function PedidosHub() {
  const [sub, setSub] = useState<Sub>('lista');
  const [abrirNovo, setAbrirNovo] = useState(false);
  const [chave, setChave] = useState(0);

  return (
    <View style={s.tela}>
      <View style={[s.linha, { paddingHorizontal: 16, paddingTop: 12 }]}>
        {ABAS.map(([id, rotulo]) => (
          <Chip key={id} label={rotulo} on={sub === id} onPress={() => { setAbrirNovo(false); setSub(id); }} />
        ))}
      </View>
      {sub === 'lista' && <Pedidos key={chave} iniciarNovo={abrirNovo} />}
      {sub === 'procura' && <Procura />}
      {sub === 'achei' && (
        <Achei
          onProcura={() => setSub('procura')}
          onPedido={() => { setAbrirNovo(true); setChave((c) => c + 1); setSub('lista'); }}
        />
      )}
    </View>
  );
}
