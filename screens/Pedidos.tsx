import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Alert, FlatList, Image, Text, View } from 'react-native';
import * as Location from 'expo-location';
import { supabase } from '../lib/supabase';
import { Botao, Chip, s } from '../lib/ui';
import NovoPedido from './NovoPedido';
import { compartilharWhatsApp } from '../lib/share';

const RAIOS = [5, 10, 20];

export default function Pedidos({ iniciarNovo = false }: { iniciarNovo?: boolean }) {
  const [novo, setNovo] = useState(iniciarNovo);
  const [raio, setRaio] = useState(10);
  const [pos, setPos] = useState<{ lat: number; lng: number } | null>(null);
  const [lista, setLista] = useState<any[]>([]);
  const [carregando, setCarregando] = useState(false);

  useEffect(() => {
    (async () => {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') return Alert.alert('Localização necessária', 'Permita o acesso para ver pedidos perto de você.');
      const p = await Location.getCurrentPositionAsync({});
      setPos({ lat: p.coords.latitude, lng: p.coords.longitude });
    })();
  }, []);

  const carregar = useCallback(() => {
    if (!pos) return;
    setCarregando(true);
    supabase.rpc('listar_pedidos', { p_lat: pos.lat, p_lng: pos.lng, p_raio_km: raio }).then(({ data, error }) => {
      setCarregando(false);
      if (error) Alert.alert('Erro', error.message); else setLista(data ?? []);
    });
  }, [pos, raio]);

  useEffect(carregar, [carregar, novo]);

  async function encerrar(id: string) {
    const { error } = await supabase.rpc('encerrar_pedido', { p_id: id });
    if (error) Alert.alert('Erro', error.message); else carregar();
  }

  if (novo) return <NovoPedido onFim={() => setNovo(false)} />;

  return (
    <FlatList
      style={s.tela}
      contentContainerStyle={s.pad}
      data={lista}
      keyExtractor={(p) => p.id}
      ListHeaderComponent={
        <View style={s.card}>
          <Botao label="Preciso de um lar temporário" onPress={() => setNovo(true)} />
          <Text style={s.label}>Raio</Text>
          <View style={s.linha}>{RAIOS.map((r) => <Chip key={r} label={`${r} km`} on={raio === r} onPress={() => setRaio(r)} />)}</View>
        </View>
      }
      ListEmptyComponent={carregando || !pos ? <ActivityIndicator style={{ marginTop: 24 }} /> : <Text style={[s.mut, { textAlign: 'center', marginTop: 24 }]}>Nenhum pedido aberto na sua região.</Text>}
      renderItem={({ item: p }) => (
        <View style={s.card}>
          {p.fotos.length > 0 && (
            <View style={s.linha}>
              {p.fotos.map((f: string) => (
                <Image key={f} source={{ uri: supabase.storage.from('pedidos').getPublicUrl(f).data.publicUrl }}
                  style={{ width: 100, height: 100, borderRadius: 10, marginRight: 8, marginBottom: 8 }} />
              ))}
            </View>
          )}
          <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
            <Text style={{ fontWeight: '800' }}>{p.tipo} · {p.porte} · {p.sexo} · {p.idade}</Text>
            <Text style={{ fontWeight: '800', color: '#1f7a8c' }}>{p.distancia_km} km</Text>
          </View>
          <Text style={s.mut}>{p.bairro} · {p.saude} · Castrado: {p.castrado} · Vacinado: {p.vacinado} · Convive com outros: {p.convive}</Text>
          <Text style={{ marginTop: 6 }}>{p.descricao}</Text>
          {p.meu && <Botao label="Encerrar pedido" onPress={() => encerrar(p.id)} alt />}
          <Botao label="Compartilhar no WhatsApp" alt onPress={() => compartilharWhatsApp(`🐾 Lar temporário em ${p.bairro}: ${p.tipo} ${p.porte}, ${p.sexo}, ${p.idade}. ${p.descricao} Ajude pelo app Lar Temporário SP.`)} />
          {/* Etapa 2: botão "Posso ajudar" abrirá o chat */}
        </View>
      )}
    />
  );
}
