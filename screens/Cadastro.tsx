import { useEffect, useState } from 'react';
import { Alert, ScrollView, Switch, Text, TextInput, View } from 'react-native';
import * as Location from 'expo-location';
import { supabase } from '../lib/supabase';
import Verificacao from './Verificacao';
import { AJUDAS, Botao, DURACOES, Grupo, NAO_ACEITA, PORTES, rotuloDuracao, s, SEXOS, TIPOS, Unico } from '../lib/ui';

export default function Cadastro() {
  const [nome, setNome] = useState('');
  const [bairro, setBairro] = useState('');
  const [endereco, setEndereco] = useState('');
  const [whatsapp, setWhatsapp] = useState('');
  const [pix, setPix] = useState('');
  const [tipos, setTipos] = useState<string[]>([]);
  const [portes, setPortes] = useState<string[]>([]);
  const [sexos, setSexos] = useState<string[]>([]);
  const [ajuda, setAjuda] = useState<string[]>([]);
  const [duracao, setDuracao] = useState(30);
  const [naoAceita, setNaoAceita] = useState<string[]>([]);
  const [disponivel, setDisponivel] = useState(true);
  const [salvando, setSalvando] = useState(false);

  useEffect(() => {
    supabase.rpc('meu_cadastro').then(({ data }) => {
      if (!data) return;
      setNome(data.nome); setBairro(data.bairro); setEndereco(data.endereco ?? ''); setWhatsapp(data.whatsapp ?? '');
      setPix(data.pix ?? ''); setTipos(data.tipos); setPortes(data.portes); setSexos(data.sexos); setAjuda(data.ajuda);
      setDuracao(data.duracao); setNaoAceita(data.nao_aceita); setDisponivel(data.disponivel);
    });
  }, []);

  async function salvar() {
    if (!nome.trim() || !bairro.trim()) return Alert.alert('Faltam dados', 'Preencha nome e bairro.');
    const { status } = await Location.requestForegroundPermissionsAsync();
    if (status !== 'granted') return Alert.alert('Localização necessária', 'Precisamos dela para calcular a distância até quem procura. Ela nunca é exibida para outras pessoas.');
    setSalvando(true);
    const p = await Location.getCurrentPositionAsync({});
    const { error } = await supabase.rpc('salvar_voluntario', {
      p_nome: nome.trim(), p_bairro: bairro.trim(), p_lat: p.coords.latitude, p_lng: p.coords.longitude,
      p_tipos: tipos, p_portes: portes, p_sexos: sexos, p_ajuda: ajuda,
      p_duracao: duracao, p_nao_aceita: naoAceita, p_disponivel: disponivel,
      p_pix: pix.trim(), p_endereco: endereco.trim(), p_whatsapp: whatsapp.trim(),
    });
    setSalvando(false);
    Alert.alert(error ? 'Erro ao salvar' : 'Cadastro salvo', error?.message ?? (disponivel ? 'Você já aparece nas buscas da sua região.' : 'Seu perfil está pausado e não aparece nas buscas.'));
  }

  return (
    <ScrollView style={s.tela} contentContainerStyle={s.pad} keyboardShouldPersistTaps="handled">
      <Text style={s.h}>Quero ser lar temporário</Text>
      <View style={[s.card, { marginTop: 12, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }]}>
        <View style={{ flex: 1, paddingRight: 10 }}>
          <Text style={{ fontWeight: '800' }}>{disponivel ? 'Disponível agora' : 'Pausado'}</Text>
          <Text style={s.mut}>Pause quando a casa estiver cheia. Você some das buscas até reativar.</Text>
        </View>
        <Switch value={disponivel} onValueChange={setDisponivel} />
      </View>
      <Text style={s.label}>Nome (ou nome da ONG)</Text>
      <TextInput style={s.input} value={nome} onChangeText={setNome} />
      <Text style={s.label}>Bairro (aparece para todos)</Text>
      <TextInput style={s.input} value={bairro} onChangeText={setBairro} />
      <Grupo titulo="Tipos de animal" ops={TIPOS} val={tipos} set={setTipos} />
      <Grupo titulo="Portes" ops={PORTES} val={portes} set={setPortes} />
      <Grupo titulo="Sexo" ops={SEXOS} val={sexos} set={setSexos} />
      <Unico titulo="Por quanto tempo posso ficar com o animal" ops={DURACOES.map((x) => x.l)} val={rotuloDuracao(duracao)}
        set={(l) => setDuracao(DURACOES.find((x) => x.l === l)!.d)} />
      <Grupo titulo="Não aceito" ops={NAO_ACEITA} val={naoAceita} set={setNaoAceita} />
      <Grupo titulo="Aceito doação de" ops={AJUDAS} val={ajuda} set={setAjuda} />
      <Text style={s.label}>Chave Pix (opcional, visível só para usuários logados)</Text>
      <TextInput style={s.input} value={pix} onChangeText={setPix} autoCapitalize="none" />
      <Text style={s.label}>Endereço (privado: liberado por você no chat)</Text>
      <TextInput style={s.input} value={endereco} onChangeText={setEndereco} />
      <Text style={s.label}>WhatsApp (privado: liberado por você no chat)</Text>
      <TextInput style={s.input} value={whatsapp} onChangeText={setWhatsapp} keyboardType="phone-pad" />
      <Botao label="Salvar cadastro" onPress={salvar} disabled={salvando} />
      <Verificacao />
    </ScrollView>
  );
}
