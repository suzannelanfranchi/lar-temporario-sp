import { useState } from 'react';
import { Alert, SafeAreaView, Text, TextInput, View } from 'react-native';
import { supabase } from '../lib/supabase';
import { Botao, s } from '../lib/ui';

export default function Login() {
  const [email, setEmail] = useState('');
  const [senha, setSenha] = useState('');
  const [carregando, setCarregando] = useState(false);

  async function entrar(novo: boolean) {
    if (!email || senha.length < 6) return Alert.alert('Confira os dados', 'Informe um e-mail e uma senha de pelo menos 6 caracteres.');
    setCarregando(true);
    const { error } = novo
      ? await supabase.auth.signUp({ email, password: senha })
      : await supabase.auth.signInWithPassword({ email, password: senha });
    setCarregando(false);
    if (error) Alert.alert('Não foi possível entrar', error.message);
    else if (novo) Alert.alert('Conta criada', 'Se o projeto exigir confirmação, verifique seu e-mail antes de entrar.');
  }

  return (
    <SafeAreaView style={s.tela}>
      <View style={s.pad}>
        <Text style={s.h}>🐾 Lar Temporário SP</Text>
        <Text style={s.mut}>Entre para encontrar ou oferecer um lar temporário.</Text>
        <Text style={s.label}>E-mail</Text>
        <TextInput style={s.input} value={email} onChangeText={setEmail} autoCapitalize="none" keyboardType="email-address" />
        <Text style={s.label}>Senha</Text>
        <TextInput style={s.input} value={senha} onChangeText={setSenha} secureTextEntry />
        <Botao label="Entrar" onPress={() => entrar(false)} disabled={carregando} />
        <Botao label="Criar conta" onPress={() => entrar(true)} alt disabled={carregando} />
      </View>
    </SafeAreaView>
  );
}
