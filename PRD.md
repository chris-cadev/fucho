# 📄 PRODUCT REQUIREMENTS DOCUMENT

## Proyecto: Plataforma Centralizada para Retas de Fútbol

**Versión:** 1.0
**Fecha:** 2026
**Autor:** [[Christian Camacho]]

---

## 1. Visión del Producto

### 1.1 Problema

La organización de retas de fútbol amateur depende actualmente de:

* Grupos de WhatsApp
* Memoria colectiva
* Cobros manuales
* Acuerdos verbales
* Registros informales

Esto genera:

* Pérdida de tiempo
* Confusión
* Desorganización
* Sobrecarga en el organizador

---

### 1.2 Solución

Una plataforma digital (móvil + web) que centraliza:

* Organización
* Pagos
* Juego
* Estadísticas
* Historial

Automatizando procesos y reduciendo fricción.

---

### 1.3 Objetivo Principal

Reducir en al menos 70% la carga operativa del organizador.

---

## 2. Usuarios Objetivo

### 2.1 Usuario Primario

* Jugadores recurrentes (16–40 años)
* Juegan 1–3 veces por semana
* Todos usan smartphone

### 2.2 Usuario Secundario

* Organizadores
* Capitanes
* Administradores

---

## 3. Principios de Diseño (HCI)

### 3.1 Reducción de Carga Cognitiva

* Máximo 3 interacciones por tarea frecuente
* Uso de valores por defecto
* Automatización progresiva

### 3.2 Visibilidad del Sistema

Siempre mostrar:

* Estado del partido
* Pagos
* Turnos
* Tiempo
* Equipos

---

### 3.3 Prevención de Errores

* Confirmación colectiva
* Historial editable
* Validación cruzada

---

### 3.4 Reconocimiento sobre Memoria

* Reglas visibles
* Datos accesibles
* Contexto permanente

---

## 4. Casos de Uso

### 4.1 Antes del Partido

* Ver clima
* Votar asistencia
* Confirmar cancha
* Realizar pago
* Recibir recordatorios

### 4.2 Durante el Partido

* Iniciar cronómetro
* Mostrar marcador
* Registrar eventos
* Auto matchmaking
* Control de rotaciones

### 4.3 Después del Partido

* Ver estadísticas
* Subir links de video
* Consultar rankings
* Recibir resumen

---

## 5. User Journey

### 5.1 Jugador

1. Recibe invitación
2. Confirma asistencia
3. Realiza pago
4. Llega a la cancha
5. Juega
6. Consulta resultados

### 5.2 Organizador

1. Programa sesión
2. Publica datos de pago
3. Supervisa juego
4. Participa

---

## 6. Funcionalidades

---

### 6.1 Organización

* Programación automática
* Votaciones
* Gestión de canchas
* Pronóstico climático
* Invitaciones

---

### 6.2 Pagos

* Cuenta privada visible solo a participantes
* Confirmación
* Historial
* Estado pendiente/pagado

---

### 6.3 Juego

* Cronómetro compartido
* Marcador en tiempo real
* Reglas integradas
* Registro de faltas
* Registro de tiros

---

### 6.4 Matchmaking

* Equipos automáticos
* Balance por nivel
* Rotación inteligente
* Gestión de fatiga

---

### 6.5 Estadísticas

* Ranking general
* MVP
* Goleo
* Asistencias
* Historial anual

---

### 6.6 Multimedia

* Registro de links externos (YouTube)
* Asociación a partidos

---

### 6.7 Automatización

* Recordatorios
* Reportes automáticos
* Programación recurrente
* Modo organizador automático

---

## 7. Reglas del Juego

* Duración: 5 minutos
* Empate: ambos equipos salen
* Gol: permanece el anotador
* Dos goles: fin inmediato
* Validación colectiva

---

## 8. Requerimientos Técnicos

### 8.1 Arquitectura

* Backend: API central REST/GraphQL
* Auth: JWT/OAuth
* DB: PostgreSQL
* Cache: Redis

### 8.2 Frontend

* Mobile: Flutter / React Native
* Web: React / Next.js

### 8.3 Integraciones

* Clima API
* Pagos
* Google Maps
* YouTube

---

## 9. Modelo de Datos

### 9.1 Entidades Principales

* Usuario
* Partido
* Equipo
* Evento
* Pago
* Cancha
* Video
* Temporada

---

## 10. Seguridad y Privacidad

* Cifrado de pagos
* Control de acceso
* Roles
* Protección de datos

---

## 11. MVP (Versión Inicial)

### Incluye

* Registro de usuarios
* Programación
* Cronómetro
* Marcador
* Votaciones
* Pagos
* Rankings básicos

### Excluye

* IA avanzada
* Marketplace
* Moderación automática

---

## 12. Métricas de Éxito

* Retención mensual
* % automatización
* Usuarios activos
* Tiempo ahorrado
* Partidos registrados

---

## 13. Roadmap

### Fase 1 (0–3 meses)

* MVP
* Beta cerrada

### Fase 2 (3–6 meses)

* Automatización
* Matchmaking avanzado

### Fase 3 (6–12 meses)

* IA predictiva
* Escalamiento

---

## 14. Gobernanza del PRD

* Versionado semántico
* Registro de cambios
* Revisión mensual

---

## 15. Instrucciones para IA

Este documento es la fuente principal del producto.

Reglas:

1. No contradigas este PRD.
2. Prioriza HCI.
3. Minimiza fricción.
4. Respeta reglas del juego.
5. Mantén centralización.
6. Propón mejoras alineadas.

---

# ✅ Prompt Base para Usar con IA

Guarda este prompt:

> Usa el PRD adjunto como contexto principal.
> No elimines funcionalidades existentes.
> Si propones cambios, indícalos claramente.
> Prioriza reducción de carga cognitiva.
> Mantén compatibilidad con el MVP.
