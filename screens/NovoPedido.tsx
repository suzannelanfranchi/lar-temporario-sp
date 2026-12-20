import { useState } from 'react';
import { Alert, Image, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import * as Location from 'expo-location';
import { supabase } from '../lib/supabase';
import { Botao, IDADES, PORTES, SAUDE, s, SEXOS, SIM_NAO, TIPOS, Unico } from '../lib/ui';

export default function NovoPedido({ onFim }: { onFim: () => void }) {
  const [tipo, setTipo] = useState('');
  const [porte, setPorte] = useState('');
  const [sexo, setSexo] = useState('');
  const [idade, setIdade] = useState('');
  const [castrado, setCastrado] = useState('Não sei');
  const [vacinado, setVacinado] = useState('Não sei');
  const [convive, setConvive] = useState('Não sei');
  const [saude, setSaude] = useState('');
  const [bairro, setBairro] = useState('');
  const [descricao, setDescricao] = useState('');
  const [fotos, setFotos] = useState<string[]>([]);
  const [enviando, setEnviando] = useState(false);

  async function escolherFotos() {
    const r = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'], allowsMultipleSelection: true, selectionLimit: 3 - fotos.length, quality: 0.6,
    });
    if (!r.canceled) setFotos([...fotos, ...r.assets.map((a) => a.uri)].slice(0, 3));
  }

  async function publicar() {
    if (!tipo || !porte || !sexo || !idade || !saude) return Alert.alert('Faltam dados', 'Escolha tipo, porte, sexo, idade e saúde do animal.');
    if (!bairro.trim() || !descricao.trim()) return Alert.alert('Faltam dados', 'Informe o bairro e conte a situação do animal.');
    const perm = await Location.requestForegroundPermissionsAsync();
    if (perm.status !== 'granted') return Alert.alert('Localização necessária', 'Usamos a sua localização atual (onde o animal está) para avisar voluntários próximos.');
    setEnviando(true);
    try {
      const { data: u } = await supabase.auth.getUser();
      const caminhos: string[] = [];
      for (const uri of fotos) {
        const buf = await (await fetch(uri)).arrayBuffer();
        const caminho = `${u.user!.id}/${Date.now()}-${caminhos.length}.jpg`;
        const { error } = await supabase.storage.from('pedidos').upload(caminho, buf, { contentType: 'image/jpeg' });
        if (error) throw error;
        caminhos.push(caminho);
      }
      const p = await Location.getCurrentPositionAsync({});
      const { error } = await supabase.rpc('criar_pedido', {
        p_tipo: tipo, p_porte: porte, p_sexo: sexo, p_idade: idade, p_castrado: castrado, p_vacinado: vacinado,
        p_convive: convive, p_saude: saude, p_descricao: descricao.trim(), p_bairro: bairro.trim(),
        p_lat: p.coords.latitude, p_lng: p.coords.longitude, p_fotos: caminhos,
      });
      if (error) throw error;
      Alert.alert('Pedido publicado', 'Voluntários da região poderão ver o pedido.');
      onFim();
    } catch (e: any) {
      Alert.alert('Erro ao publicar', e.message ?? 'Tente novamente.');
    } finally {
      setEnviando(false);
    }
  }

  return (
    <ScrollView style={s.tela} contentContainerStyle={s.pad} keyboardShouldPersistTaps="handled">
      <Pressable onPress={onFim}><Text style={{ color: '#1f7a8c', fontWeight: '800' }}>← Voltar</Text></Pressable>
      <Text style={s.h}>Pedido de ajuda</Text>
      <Text style={s.label}>Fotos (até 3)</Text>
      <View style={s.linha}>
        {fotos.map((f) => (
          <Pressable key={f} onPress={() => setFotos(fotos.filter((x) => x !== f))} accessibilityLabel="Remover foto">
            <Image source={{ uri: f }} style={{ width: 96, height: 96, borderRadius: 10, marginRight: 8, marginBottom: 8 }} />
          </Pressable>
        ))}
        {fotos.length < 3 && <Botao label="+ Foto" onPress={escolherFotos} alt />}
      </View>
      {fotos.length > 0 && <Text style={s.mut}>Toque em uma foto para remover.</Text>}
      <Unico titulo="Tipo" ops={TIPOS} val={tipo} set={setTipo} />
      <Unico titulo="Porte" ops={PORTES} val={porte} set={setPorte} />
      <Unico titulo="Sexo" ops={SEXOS} val={sexo} set={setSexo} />
      <Unico titulo="Idade" ops={IDADES} val={idade} set={setIdade} />
      <Unico titulo="Saúde" ops={SAUDE} val={saude} set={setSaude} />
      <Unico titulo="Castrado?" ops={SIM_NAO} val={castrado} set={setCastrado} />
      <Unico titulo="Vacinado?" ops={SIM_NAO} val={vacinado} set={setVacinado} />
      <Unico titulo="Convive bem com outros animais?" ops={SIM_NAO} val={convive} set={setConvive} />
      <Text style={s.label}>Bairro onde o animal está</Text>
      <TextInput style={s.input} value={bairro} onChangeText={setBairro} />
      <Text style={s.label}>Detalhes do animal (onde foi achado, comportamento, detalhes de saúde)</Text>
      <TextInput style={[s.input, { minHeight: 90 }]} value={descricao} onChangeText={setDescricao} multiline textAlignVertical="top" />
      <Botao label="Publicar pedido" onPress={publicar} disabled={enviando} />
    </ScrollView>
  );
}
