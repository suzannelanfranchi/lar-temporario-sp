import { useEffect, useState } from 'react';
import { Pressable, SafeAreaView, Text, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import type { Session } from '@supabase/supabase-js';
import { supabase } from './lib/supabase';
import { cor, s } from './lib/ui';
import Login from './screens/Login';
import Buscar from './screens/Buscar';
import Pedidos from './screens/PedidosHub';
import Cadastro from './screens/Cadastro';

type AbaId = 'buscar' | 'pedidos' | 'cadastro';

export default function App() {
  const [sessao, setSessao] = useState<Session | null>(null);
  const [pronto, setPronto] = useState(false);
  const [aba, setAba] = useState<AbaId>('buscar');

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => { setSessao(data.session); setPronto(true); });
    const { data: sub } = supabase.auth.onAuthStateChange((_e, sess) => setSessao(sess));
    return () => sub.subscription.unsubscribe();
  }, []);

  if (!pronto) return null;
  if (!sessao) return <Login />;

  const Aba = ({ id, rotulo }: { id: AbaId; rotulo: string }) => (
    <Pressable onPress={() => setAba(id)} style={{ flex: 1, padding: 14, alignItems: 'center' }}>
      <Text style={{ fontWeight: aba === id ? '800' : '600', color: aba === id ? cor.pri : cor.mut }}>{rotulo}</Text>
    </Pressable>
  );

  return (
    <SafeAreaView style={s.tela}>
      <StatusBar style="dark" />
      <View style={{ flex: 1 }}>{aba === 'buscar' ? <Buscar /> : aba === 'pedidos' ? <Pedidos /> : <Cadastro />}</View>
      <View style={{ flexDirection: 'row', borderTopWidth: 1, borderColor: cor.line, backgroundColor: '#fff' }}>
        <Aba id="buscar" rotulo="🔍 Buscar" />
        <Aba id="pedidos" rotulo="🆘 Pedidos" />
        <Aba id="cadastro" rotulo="🏠 Cadastro" />
        <Pressable onPress={() => supabase.auth.signOut()} style={{ flex: 1, padding: 14, alignItems: 'center' }}>
          <Text style={{ color: cor.mut, fontWeight: '600' }}>Sair</Text>
        </Pressable>
      </View>
    </SafeAreaView>
  );
}
