import { useEffect, useState } from 'react';
import { ActivityIndicator, Alert, FlatList, Text, View } from 'react-native';
import * as Location from 'expo-location';
import { supabase } from '../lib/supabase';
import { alterna, Botao, Chip, PORTES, rotuloDuracao, s, SEXOS, TIPOS } from '../lib/ui';

const RAIOS = [3, 5, 10, 20];

export default function Buscar() {
  const [pos, setPos] = useState<{ lat: number; lng: number } | null>(null);
  const [raio, setRaio] = useState(5);
  const [tipos, setTipos] = useState<string[]>([]);
  const [portes, setPortes] = useState<string[]>([]);
  const [sexos, setSexos] = useState<string[]>([]);
  const [lista, setLista] = useState<any[]>([]);
  const [carregando, setCarregando] = useState(false);

  useEffect(() => {
    (async () => {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') return Alert.alert('Localização necessária', 'Permita o acesso à localização para buscar voluntários perto de você.');
      const p = await Location.getCurrentPositionAsync({});
      setPos({ lat: p.coords.latitude, lng: p.coords.longitude });
    })();
  }, []);

  useEffect(() => {
    if (!pos) return;
    setCarregando(true);
    supabase
      .rpc('buscar_voluntarios', { p_lat: pos.lat, p_lng: pos.lng, p_raio_km: raio, p_tipos: tipos, p_portes: portes, p_sexos: sexos })
      .then(({ data, error }) => {
        setCarregando(false);
        if (error) Alert.alert('Erro na busca', error.message);
        else setLista(data ?? []);
      });
  }, [pos, raio, tipos, portes, sexos]);

  const filtros = (
    <View style={s.card}>
      <Text style={s.label}>Raio de busca</Text>
      <View style={s.linha}>{RAIOS.map((r) => <Chip key={r} label={`${r} km`} on={raio === r} onPress={() => setRaio(r)} />)}</View>
      <Text style={s.label}>Tipo do animal</Text>
      <View style={s.linha}>{TIPOS.map((t) => <Chip key={t} label={t} on={tipos.includes(t)} onPress={() => setTipos(alterna(tipos, t))} />)}</View>
      <Text style={s.label}>Porte</Text>
      <View style={s.linha}>{PORTES.map((t) => <Chip key={t} label={t} on={portes.includes(t)} onPress={() => setPortes(alterna(portes, t))} />)}</View>
      <Text style={s.label}>Sexo</Text>
      <View style={s.linha}>{SEXOS.map((t) => <Chip key={t} label={t} on={sexos.includes(t)} onPress={() => setSexos(alterna(sexos, t))} />)}</View>
    </View>
  );

  return (
    <FlatList
      style={s.tela}
      contentContainerStyle={s.pad}
      data={lista}
      keyExtractor={(v) => v.user_id}
      ListHeaderComponent={filtros}
      ListEmptyComponent={
        carregando || !pos ? <ActivityIndicator style={{ marginTop: 24 }} /> : (
          <View style={[s.card, { alignItems: 'center' }]}>
            <Text style={s.mut}>Nenhum voluntário cadastrado na sua região com esses filtros.</Text>
            {raio < 20 && <Botao label="Aumentar o raio" onPress={() => setRaio(20)} />}
          </View>
        )
      }
      renderItem={({ item: v }) => (
        <View style={s.card}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
            <Text style={{ fontWeight: '800', fontSize: 16 }}>{v.nome}</Text>
            <Text style={{ fontWeight: '800', color: '#1f7a8c' }}>{v.distancia_km} km</Text>
          </View>
          <Text style={s.mut}>{v.bairro} · Membro novo, sem avaliações</Text>
          {(v.ong_confirmada || v.tel_verificado) && (
            <Text style={{ color: '#2e8b57', fontWeight: '800', marginTop: 4 }}>{v.ong_confirmada ? '🏅 ONG confirmada   ' : ''}{v.tel_verificado ? '📱 Telefone verificado' : ''}</Text>
          )}
          <Text style={{ marginTop: 6 }}>{[...v.tipos, ...v.portes, ...v.sexos].join(' · ')}</Text>
          <Text style={s.mut}>{v.ajuda.length ? `Aceita doação de: ${v.ajuda.join(', ')}` : 'Não precisa de ajuda no momento'}</Text>
          <Text style={s.mut}>{rotuloDuracao(v.duracao_max_dias)}{v.nao_aceita.length ? ` · Não aceita: ${v.nao_aceita.join(', ')}` : ''}</Text>
          {/* Etapa 2: botão "Pedir lar temporário" abrirá o chat */}
        </View>
      )}
    />
  );
}
