import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ImageBackground,
  Alert,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { Ionicons } from 'react-native-vector-icons';
import * as Google from 'expo-auth-session/providers/google';
import * as Facebook from 'expo-auth-session/providers/facebook';
import styles from '../styles/styles';

import { login as loginAPI, buscarUsuarioPorEmail } from '../services/userService';
import { useUsuario } from '../contexts/UserContext';

export default function LoginScreen() {
  const navigation = useNavigation();
  const { login } = useUsuario();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  const validarEmail = (email) => {
    const regexEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return regexEmail.test(email.trim());
  };

  const handleLogin = async () => {
    if (!email || !password) {
      Alert.alert('Campos obrigatórios', 'Preencha o e-mail e a senha para continuar.');
      return;
    }

    if (!validarEmail(email)) {
      Alert.alert('E-mail inválido', 'Digite um e-mail válido, como exemplo@dominio.com');
      return;
    }

    try {
      const token = await loginAPI(email, password);
      const userData = await buscarUsuarioPorEmail(email);
      login({ ...userData, token });
      navigation.navigate('Home');
    } catch (err) {
      let mensagem = 'Erro inesperado. Tente novamente.';

      if (err.response) {
        if (err.response.status === 401) {
          mensagem = 'E-mail ou senha incorretos.';
        } else if (err.response.data?.message) {
          mensagem = err.response.data.message;
        } else {
          mensagem = `Erro ${err.response.status}.`;
        }
      } else if (err.request) {
        mensagem = 'Sem resposta do servidor. Verifique sua conexão.';
      } else if (err.message) {
        mensagem = err.message;
      }

      Alert.alert('Erro no login', mensagem);
    }
  };

  return (
    <ImageBackground source={require('../../assets/placeholders/bg.jpg')} style={styles.container}>
      <View style={styles.card}>
        <Text style={styles.brand}>Looksy</Text>
        <Text style={styles.slogan}>Moda Inteligente e Personalizada</Text>

        <View style={styles.inputContainer}>
          <Ionicons name="mail-outline" size={20} color="#966D46" style={styles.icon} />
          <TextInput
            style={styles.input}
            placeholder="E-mail"
            placeholderTextColor="#966D46"
            value={email}
            onChangeText={setEmail}
          />
        </View>

        <View style={styles.inputContainer}>
          <Ionicons name="lock-closed-outline" size={20} color="#966D46" style={styles.icon} />
          <TextInput
            style={styles.input}
            placeholder="Senha"
            placeholderTextColor="#966D46"
            secureTextEntry
            value={password}
            onChangeText={setPassword}
          />
        </View>

        <TouchableOpacity style={styles.button} onPress={handleLogin}>
          <Text style={styles.buttonText}>Entrar</Text>
        </TouchableOpacity>

        <TouchableOpacity onPress={() => navigation.navigate('Signup')}>
          <Text style={styles.linkText}>Não possui cadastro? Crie uma conta</Text>
        </TouchableOpacity>
      </View>
    </ImageBackground>
  );
}
