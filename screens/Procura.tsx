import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Alert, FlatList, ScrollView, Text, TextInput, View } from 'react-native';
import * as Location from 'expo-location';
import { supabase } from '../lib/supabase';
import { compartilharWhatsApp } from '../lib/share';
import { Botao, PORTES, s, TIPOS, Unico } from '../lib/ui';

export default function Procura() {
  const [pos, setPos] = useState<{ lat: number; lng: number } | null>(null);
  const [lista, setLista] = useState<any[]>([]);
  const [novo, setNovo] = useState(false);
  const [carregando, setCarregando] = useState(false);
  const [nome, setNome] = useState('');
  const [tipo, setTipo] = useState('');
  const [porte, setPorte] = useState('');
  const [bairro, setBairro] = useState('');
  const [desc, setDesc] = useState('');

  useEffect(() => {
    (async () => {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') return Alert.alert('Localização necessária', 'Permita o acesso para ver animais procurados perto de você.');
      const p = await Location.getCurrentPositionAsync({});
      setPos({ lat: p.coords.latitude, lng: p.coords.longitude });
    })();
  }, []);

  const carregar = useCallback(() => {
    if (!pos) return;
    setCarregando(true);
    supabase.rpc('listar_procuras', { p_lat: pos.lat, p_lng: pos.lng, p_raio_km: 20 }).then(({ data, error }) => {
      setCarregando(false);
      if (error) Alert.alert('Erro', error.message); else setLista(data ?? []);
    });
  }, [pos]);
  useEffect(carregar, [carregar, novo]);

  async function publicar() {
    if (!tipo || !porte || !bairro.trim() || !desc.trim()) return Alert.alert('Faltam dados', 'Informe tipo, porte, bairro e detalhes.');
    const atual = await Location.getCurrentPositionAsync({});
    const { error } = await supabase.rpc('criar_procura', {
      p_nome: nome.trim(), p_tipo: tipo, p_porte: porte, p_bairro: bairro.trim(), p_descricao: desc.trim(),
      p_lat: atual.coords.latitude, p_lng: atual.coords.longitude,
    });
    if (error) return Alert.alert('Erro ao publicar', error.message);
    setNome(''); setTipo(''); setPorte(''); setBairro(''); setDesc(''); setNovo(false);
  }

  if (novo) {
    return (
      <ScrollView style={s.tela} contentContainerStyle={s.pad} keyboardShouldPersistTaps="handled">
        <Text style={s.h}>Procura-se</Text>
        <Text style={s.label}>Nome do animal (opcional)</Text>
        <TextInput style={s.input} value={nome} onChangeText={setNome} />
        <Unico titulo="Tipo" ops={TIPOS} val={tipo} set={setTipo} />
        <Unico titulo="Porte" ops={PORTES} val={porte} set={setPorte} />
        <Text style={s.label}>Bairro onde sumiu</Text>
        <TextInput style={s.input} value={bairro} onChangeText={setBairro} />
        <Text style={s.label}>Detalhes (cor, coleira, quando sumiu)</Text>
        <TextInput style={[s.input, { minHeight: 90 }]} value={desc} onChangeText={setDesc} multiline textAlignVertical="top" />
        <Botao label="Publicar Procura-se" onPress={publicar} />
        <Botao label="Cancelar" onPress={() => setNovo(false)} alt />
      </ScrollView>
    );
  }

  return (
    <FlatList
      style={s.tela}
      contentContainerStyle={s.pad}
      data={lista}
      keyExtractor={(q) => q.id}
      ListHeaderComponent={<View style={s.card}><Text style={s.mut}>Perdeu seu animal? Publique aqui. Quem achou um bicho confere esta lista antes de buscar lar.</Text><Botao label="Perdi meu animal" onPress={() => setNovo(true)} /></View>}
      ListEmptyComponent={carregando || !pos ? <ActivityIndicator style={{ marginTop: 24 }} /> : <Text style={[s.mut, { textAlign: 'center', marginTop: 24 }]}>Nenhum animal procurado na sua região.</Text>}
      renderItem={({ item: q }) => (
        <View style={s.card}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
            <Text style={{ fontWeight: '800' }}>{q.nome || 'Sem nome'} · {q.tipo} · {q.porte}</Text>
            <Text style={{ fontWeight: '800', color: '#1f7a8c' }}>{q.distancia_km} km</Text>
          </View>
          <Text style={s.mut}>{q.bairro}</Text>
          <Text style={{ marginTop: 6 }}>{q.descricao}</Text>
          <Botao label="Compartilhar no WhatsApp" alt onPress={() => compartilharWhatsApp(`🔎 PROCURA-SE ${q.nome || 'animal'} (${q.tipo} ${q.porte}) em ${q.bairro}. ${q.descricao}`)} />
          {q.meu && <Botao label="Já encontrei" alt onPress={async () => { await supabase.rpc('encerrar_procura', { p_id: q.id }); carregar(); }} />}
        </View>
      )}
    />
  );
}
