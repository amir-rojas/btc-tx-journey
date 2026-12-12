/** Words of the fundamentals page. The keys and addresses come from src/lib/keys.mjs. */
import type { ComponentProps } from 'astro/types';
import type Tag from '../components/ui/Tag.astro';

type Tone = ComponentProps<typeof Tag>['tone'];
type Stage = {
	/** Value of the wallet shown on the screen. */
	key: 'phrase' | 'private' | 'public' | 'address';
	name: string;
	text: string;
	who: string;
	tone: Tone;
	/** How the next value is obtained from this one. */
	next?: string;
};

/** Public test phrases from the BIP-39 standard. Nobody should ever send funds to them. */
export const PHRASES = [
	'legal winner thank year wave sausage worth useful legal winner thank yellow',
	'letter advice cage absurd amount doctor acoustic avoid letter advice cage above',
	'ozone drill grab fiber curtain grace pudding thank cruise elder eight picnic',
];

export const STAGES: Stage[] = [
	{ key: 'phrase', name: 'Frase semilla', who: 'Secreta', tone: 'danger', text: 'Doce palabras que resumen toda la wallet. Quien las tiene puede gastar todo, así que se anotan en papel y nunca se escriben en una web.', next: 'Se deriva con BIP-32' },
	{ key: 'private', name: 'Clave privada', who: 'Secreta', tone: 'danger', text: 'Un número de 256 bits. Es lo que firma tus pagos, y de una sola frase salen miles.', next: 'Se multiplica sobre la curva secp256k1' },
	{ key: 'public', name: 'Clave pública', who: 'Se puede compartir', tone: 'info', text: 'Permite comprobar una firma sin conocer la clave privada. Así verifica la red que el pago es tuyo.', next: 'Se resume con SHA-256 y RIPEMD-160' },
	{ key: 'address', name: 'Dirección', who: 'Pública', tone: 'valid', text: 'Lo que le das a quien te va a pagar. Es un resumen de la clave pública, más corto y con un control contra errores al copiar.' },
];

/** `vsize` is what spending one input of that kind takes in a transaction, in vB. */
export const FORMATS = [
	{ key: 'legacy', prefix: '1', name: 'Legacy', code: 'P2PKH', vsize: 148, text: 'El formato original. Sigue funcionando, pero es el más caro de gastar.' },
	{ key: 'p2sh', prefix: '3', name: 'Script', code: 'P2SH', vsize: 91, text: 'Paga a unas condiciones en lugar de a una clave. Aquí envuelve una dirección SegWit; también se usa para firmas múltiples.' },
	{ key: 'segwit', prefix: 'bc1q', name: 'SegWit', code: 'P2WPKH', vsize: 68, text: 'Separa la firma del resto de los datos y por eso ocupa menos. Es la habitual en las wallets de hoy.' },
	{ key: 'taproot', prefix: 'bc1p', name: 'Taproot', code: 'P2TR', vsize: 57.5, text: 'La más reciente. Un pago con condiciones complejas puede verse igual que uno simple, lo que mejora la privacidad.' },
] as const;

/** Fee rate of the examples: the same "Media" priority as the cover of the journey. */
export const RATE = 12;

export const CUSTODY = [
	{
		owner: 'Las guarda otro',
		summary: 'Tienes un saldo a tu favor, no bitcoins. Dependes de que esa empresa responda.',
		own: false,
		places: [
			{ name: 'Cuenta en un exchange', state: 'Conectada', good: 'Recuperas el acceso con tu contraseña y operas rápido.', risk: 'Si la empresa quiebra, sufre un robo o bloquea tu cuenta, puedes perderlo todo.' },
			{ name: 'Reservas del exchange', state: 'Sin conexión', good: 'La empresa guarda así la mayoría de los fondos, lejos de internet.', risk: 'Hay menos riesgo de robo, pero las claves siguen sin ser tuyas.' },
		],
	},
	{
		owner: 'Las guardas tú',
		summary: 'Nadie puede gastar ni bloquear tus fondos. Tampoco hay a quién reclamar si pierdes la frase.',
		own: true,
		places: [
			{ name: 'App en el teléfono', state: 'Conectada', good: 'Firmas al momento. Cómoda para gastos del día a día.', risk: 'Un teléfono infectado puede filtrar las claves.' },
			{ name: 'Wallet física', state: 'Sin conexión', good: 'La firma ocurre dentro del dispositivo y la clave nunca sale de él.', risk: 'Si pierdes el dispositivo y también la frase, no hay forma de recuperarlos.' },
		],
	},
];
