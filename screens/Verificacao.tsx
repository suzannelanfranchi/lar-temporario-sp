import { useEffect, useState } from 'react';
import { Alert, Text, TextInput, View } from 'react-native';
import { supabase } from '../lib/supabase';
import { Botao, s } from '../lib/ui';

export default function Verificacao() {
  const [status, setStatus] = useState({ tel_verificado: false, ong: '' });
  const [tel, setTel] = useState('');
  const [codigo, setCodigo] = useState('');
  const [enviado, setEnviado] = useState(false);
  const [doc, setDoc] = useState('');

  const carregar = () => { supabase.rpc('meu_status').then(({ data }) => { if (data) setStatus(data); }); };
  useEffect(carregar, []);
  const fone = () => `+55${tel.replace(/\D/g, '')}`;

  async function enviar() {
    if (tel.replace(/\D/g, '').length < 10) return Alert.alert('Telefone inválido', 'Informe o telefone com DDD.');
    const { error } = await supabase.auth.updateUser({ phone: fone() });
    if (error) Alert.alert('Não foi possível enviar o código', error.message); else setEnviado(true);
  }
  async function confirmar() {
    const { error } = await supabase.auth.verifyOtp({ phone: fone(), token: codigo.trim(), type: 'phone_change' });
    if (error) return Alert.alert('Código incorreto', error.message);
    setEnviado(false); carregar();
  }
  async function pedirSelo() {
    if (doc.trim().length < 5) return Alert.alert('Faltam dados', 'Informe o CNPJ ou um link que comprove a atuação.');
    const { error } = await supabase.rpc('solicitar_selo_ong', { p_documento: doc.trim() });
    if (error) Alert.alert('Erro', error.message); else carregar();
  }

  return (
    <View style={[s.card, { marginTop: 18 }]}>
      <Text style={s.h}>Selos de confiança</Text>
      <Text style={s.label}>📱 Telefone: {status.tel_verificado ? '✔ verificado' : 'não verificado'}</Text>
      {!status.tel_verificado && (enviado ? (
        <>
          <TextInput style={s.input} value={codigo} onChangeText={setCodigo} keyboardType="number-pad" placeholder="Código recebido por SMS" />
          <Botao label="Confirmar código" onPress={confirmar} />
        </>
      ) : (
        <>
          <TextInput style={s.input} value={tel} onChangeText={setTel} keyboardType="phone-pad" placeholder="(11) 90000-0000" />
          <Botao label="Enviar código por SMS" onPress={enviar} alt />
        </>
      ))}
      <Text style={[s.label, { marginTop: 16 }]}>🏅 ONG confirmada: {status.ong === 'ok' ? '✔ selo ativo' : status.ong === 'analise' ? 'em análise' : 'não solicitado'}</Text>
      {!status.ong && (
        <>
          <Text style={s.mut}>Para ONGs e grupos de protetores: informe CNPJ ou link que comprove a atuação.</Text>
          <TextInput style={[s.input, { marginTop: 6 }]} value={doc} onChangeText={setDoc} autoCapitalize="none" />
          <Botao label="Solicitar selo de ONG" onPress={pedirSelo} alt />
        </>
      )}
    </View>
  );
}
