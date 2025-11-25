<script>
	import { goto } from '$app/navigation';
</script>

<div class="max-w-7xl mx-auto px-4 py-12">
	<!-- Hero Section -->
	<div class="text-center mb-12">
		<h1 class="text-5xl font-bold text-gray-900 mb-4">
			Mini Marketplace de Serviços
		</h1>
		<p class="text-xl text-gray-600 mb-8">
			Encontre profissionais qualificados para seus serviços
		</p>
		<div class="flex justify-center gap-4">
			<button
				on:click={() => goto('/services')}
				class="px-8 py-3 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 text-lg font-semibold"
			>
				Ver Serviços
			</button>
			<button
				on:click={() => goto('/register')}
				class="px-8 py-3 bg-white text-indigo-600 border-2 border-indigo-600 rounded-lg hover:bg-indigo-50 text-lg font-semibold"
			>
				Cadastrar como Prestador
			</button>
		</div>
	</div>

	<!-- Features -->
	<div class="grid md:grid-cols-3 gap-8 mt-16">
		<div class="text-center p-6">
			<div class="text-4xl mb-4">🔍</div>
			<h3 class="text-xl font-semibold mb-2">Busca Fácil</h3>
			<p class="text-gray-600">
				Encontre o profissional ideal com nossa busca inteligente
			</p>
		</div>
		<div class="text-center p-6">
			<div class="text-4xl mb-4">📅</div>
			<h3 class="text-xl font-semibold mb-2">Agendamento Online</h3>
			<p class="text-gray-600">
				Escolha data e horário disponível em tempo real
			</p>
		</div>
		<div class="text-center p-6">
			<div class="text-4xl mb-4">⭐</div>
			<h3 class="text-xl font-semibold mb-2">Profissionais Qualificados</h3>
			<p class="text-gray-600">
				Prestadores verificados e avaliados por clientes
			</p>
		</div>
	</div>

	<!-- Categories -->
	<div class="mt-16">
		<h2 class="text-3xl font-bold text-center mb-8">Categorias Populares</h2>
		<div class="grid md:grid-cols-3 lg:grid-cols-6 gap-4">
			{#each ['🧹 Limpeza', '💅 Beleza', '🔨 Construção', '⚡ Elétrica', '🔧 Hidráulica', '🌱 Jardinagem'] as category}
				<button
					on:click={() => goto('/services')}
					class="p-6 bg-white rounded-lg shadow hover:shadow-lg transition-shadow text-center"
				>
					<div class="text-3xl mb-2">{category.split(' ')[0]}</div>
					<div class="font-semibold">{category.split(' ')[1]}</div>
				</button>
			{/each}
		</div>
	</div>
</div>
