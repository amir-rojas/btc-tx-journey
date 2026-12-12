/** Words of the journey page. The order of STEPS is the order of the stages in the animation. */

export const STEPS = [
	{ name: 'Firma', text: 'Tu wallet firma el pago con tu clave privada, que nunca sale de ella. Así demuestra que los fondos son tuyos.' },
	{ name: 'Mempool', text: 'Al transmitirse, tu transacción cae al mempool y espera. Cuanto más paga por vByte, más cerca de la superficie flota.' },
	{ name: 'Selección', text: 'Un minero arma su bloque: toma primero las que más pagan por vByte. Las que no caben siguen esperando.' },
	{ name: 'Proof of work', text: 'Es una lotería: el minero cambia el nonce y prueba suerte, una y otra vez, hasta que el hash empieza con suficientes ceros.' },
	{ name: 'Bloque', text: 'Cada bloque guarda el hash del anterior: por eso es una cadena. Los nodos verifican el nuevo y lo agregan.' },
	{ name: 'Confirmaciones', text: 'Cada bloque que llega encima entierra más tu transacción. Con 6 confirmaciones se considera irreversible en la práctica.' },
];

type Entry = { term: string; def: string; see?: { href: string; label: string } };

const step = (n: number) => ({ href: `#paso-${n}`, label: `Verlo en el paso ${n}` });

/** In the order the journey introduces them. `see` points to where the term can be watched working. */
export const GLOSSARY: Entry[] = [
	{ term: 'TXID', def: 'La huella digital única de tu transacción, como 4b3f…\u2060a2d1. Es lo que pegas en un explorador de bloques para encontrarla.', see: step(1) },
	{ term: 'Dirección', def: 'El destino público de un pago (bc1q…), derivado de una clave. Cualquiera puede ver sus movimientos, y por eso las transacciones se pueden rastrear.', see: { href: '/fundamentos#direcciones', label: 'Verlo en Fundamentos' } },
	{ term: 'UTXO', def: 'Una salida sin gastar. Bitcoin no tiene saldos: tu wallet junta UTXOs como billetes para pagar, y el cambio vuelve como un UTXO nuevo.' },
	{ term: 'Mempool', def: 'La sala de espera de cada nodo. Las transacciones válidas esperan aquí hasta que un minero las incluye en un bloque.', see: step(2) },
	{ term: 'Comisión (sat/vB)', def: 'Lo que pagas por cada byte virtual. No depende del monto sino del tamaño: cuanto más pagas por vByte, antes te elige un minero.', see: step(3) },
	{ term: 'Hash', def: 'Un resumen criptográfico: entra cualquier dato y sale una cadena de longitud fija. Si cambia un solo bit, el hash cambia por completo.', see: step(4) },
	{ term: 'Nonce', def: 'El número que el minero cambia una y otra vez hasta que el hash del bloque cumple la dificultad. Encontrarlo es la prueba del trabajo.', see: step(4) },
	{ term: 'Confirmación', def: 'El bloque que incluye tu transacción es la primera, y cada bloque que llega encima suma otra. Con 6, deshacerla exigiría rehacer el trabajo de los seis.', see: step(6) },
];
