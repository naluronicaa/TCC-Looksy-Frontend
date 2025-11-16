import React, { useState, useEffect } from 'react';
import {
  View, Text, FlatList, TextInput, TouchableOpacity, Image,
  SafeAreaView, Alert, ActivityIndicator
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import BottomNavBar from '../components/navigation-bar/NavBar';
import { listarRoupas } from '../services/clothesService';
import { styles } from '../styles/clothes-styles';
import ClothesEditModal from '../components/clothes/clothes';

const categoriaList = ['Parte de Cima', 'Parte de Baixo', 'Calçados', 'Acessórios', 'Corpo Inteiro'];
const subtipoList = ['Camiseta', 'Blusa', 'Casaco', 'Jaqueta', 'Calça', 'Saia', 'Short', 'Tênis', 'Bota', 'Sandália', 'Óculos', 'Chapéu', 'Bolsa', 'Jóias', 'Vestido', 'Macacão'];
const corList = ['Preto', 'Branco', 'Cinza', 'Azul', 'Verde', 'Vermelho', 'Amarelo', 'Rosa', 'Bege', 'Marrom', 'Colorido'];
const tecidoList = ['Algodão', 'Linho', 'Poliéster', 'Jeans', 'Couro', 'Sintético', 'Viscose', 'Tricô', 'Outro'];
const estacaoList = ['Verão', 'Inverno', 'Primavera', 'Outono', 'Qualquer'];
const generoList = ['Feminino', 'Masculino', 'Neutro'];
const faixaEtariaList = ['Jovem', 'Adulto', 'Maduro', 'Qualquer'];
const contextosList = [
  'Trabalho', 'Passeio de dia', 'Esportes', 'Formal', 'Encontro',
  'Balada', 'Férias', 'Casa', 'Escola', 'Outros'
];

const norm = (s) =>
  (s ?? '').toString().toLowerCase().normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '').replace(/\s+/g, '');

export default function ClothesScreen() {
  const [search, setSearch] = useState('');
  const [clothes, setClothes] = useState([]);
  const [loading, setLoading] = useState(true);

  const [editVisible, setEditVisible] = useState(false);
  const [editItem, setEditItem] = useState(null);

  const navigation = useNavigation();

  const carregarRoupas = async () => {
    try {
      setLoading(true);
      const data = await listarRoupas();
      setClothes(data);
    } catch (err) {
      Alert.alert('Erro ao carregar roupas', err.response?.data?.message || err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { carregarRoupas(); }, []);

  const openEditModal = (item) => {
    setEditItem(item);
    setEditVisible(true);
  };

  const closeEditModal = () => {
    setEditVisible(false);
    setEditItem(null);
  };

  const filteredClothes = clothes.filter((item) => {
    const q = norm(search);
    if (!q) return true;

    const nome = norm(item.nome);
    const tecido = norm(item.tecido);
    const cor = norm(item.cor);
    const categoria = norm(item.categoria);
    const estacao = norm(item.estacao_ideal || item.estacao);

    return (
      nome.includes(q) ||
      tecido.includes(q) ||
      cor.includes(q) ||
      categoria.includes(q) ||
      estacao.includes(q)
    );
  });

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.header}>
        <Text style={styles.title}>Meu Guarda-Roupa</Text>
        <TouchableOpacity
          style={styles.uploadButton}
          onPress={() => navigation.navigate('Adicionar')}
        >
          <Ionicons name="camera-outline" size={22} color="#fff" />
          <Text style={styles.uploadText}>Enviar Roupa</Text>
        </TouchableOpacity>
      </View>

      <TextInput
        style={styles.searchInput}
        placeholder="Buscar por nome, estação ..."
        placeholderTextColor="#966D46"
        value={search}
        onChangeText={setSearch}
      />

      {loading ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#966D46" />
        </View>
      ) : (
        <FlatList
          data={filteredClothes}
          keyExtractor={(item) => item.id.toString()}
          numColumns={2}
          columnWrapperStyle={styles.row}
          contentContainerStyle={styles.gridContainer}
          renderItem={({ item }) => {
            const usosText = Array.isArray(item.usos)
              ? item.usos.join(', ')
              : (item.usos || '');

            return (
              <TouchableOpacity
                style={styles.card}
                onPress={() => openEditModal(item)}
                activeOpacity={0.9}
              >
                <View style={styles.imageWrap}>
                  <Image
                    source={
                      item.foto_uri?.startsWith('data:image')
                        ? { uri: item.foto_uri }
                        : item.img || require('../../assets/placeholders/clothes-placeholder.jpg')
                    }
                    style={styles.cardImage}
                  />
                  <TouchableOpacity
                    style={styles.editBadge}
                    onPress={() => openEditModal(item)}
                  >
                    <Ionicons name="create-outline" size={16} color="#fff" />
                  </TouchableOpacity>
                </View>

                <View style={styles.infoRow}>
                  <Text style={styles.cardTitle}>{item.nome}</Text>
                </View>

                {(item.tecido || item.categoria || item.estacao_ideal) && (
                  <Text style={styles.cardDesc}>
                    {[item.tecido, item.categoria, item.estacao_ideal]
                      .filter(Boolean)
                      .join(', ')}
                  </Text>
                )}
              </TouchableOpacity>
            );
          }}
          ListEmptyComponent={
            <View style={{ padding: 20, alignItems: 'center' }}>
              <Text style={styles.emptyText}>
                Você ainda não possui nenhuma roupa salva!
              </Text>
            </View>
          }
        />
      )}

      <ClothesEditModal
        visible={editVisible}
        onClose={closeEditModal}
        item={editItem}
        onSaved={(roupaAtualizada) => {
          setClothes((prev) =>
            prev.map((r) => (r.id === roupaAtualizada.id ? roupaAtualizada : r))
          );
        }}
        onDeleted={(id) => {
          setClothes((prev) => prev.filter((r) => r.id !== id));
        }}
        categoriaList={categoriaList}
        subtipoList={subtipoList}
        corList={corList}
        tecidoList={tecidoList}
        estacaoList={estacaoList}
        generoList={generoList}
        faixaEtariaList={faixaEtariaList}
        contextosList={contextosList}
      />

      <BottomNavBar activeTab="Roupas" />
    </SafeAreaView>
  );
}
