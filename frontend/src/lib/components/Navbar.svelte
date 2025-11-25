<script>
	import { auth } from '$lib/stores/auth';
	import { goto } from '$app/navigation';

	function handleLogout() {
		auth.logout();
		goto('/');
	}
</script>

<nav class="bg-white shadow-lg">
	<div class="max-w-7xl mx-auto px-4">
		<div class="flex justify-between items-center h-16">
			<div class="flex items-center">
				<a href="/" class="text-xl font-bold text-indigo-600">
					🛍️ Marketplace
				</a>
			</div>

			<div class="flex items-center gap-4">
				{#if $auth.user}
					{#if $auth.user.role === 'provider'}
						<a href="/provider/dashboard" class="text-gray-700 hover:text-indigo-600">
							Dashboard
						</a>
						<a href="/provider/services" class="text-gray-700 hover:text-indigo-600">
							Meus Serviços
						</a>
						<a href="/provider/bookings" class="text-gray-700 hover:text-indigo-600">
							Contratações
						</a>
					{:else}
						<a href="/services" class="text-gray-700 hover:text-indigo-600">
							Serviços
						</a>
						<a href="/client/bookings" class="text-gray-700 hover:text-indigo-600">
							Minhas Contratações
						</a>
					{/if}
					<div class="flex items-center gap-2">
						<span class="text-sm text-gray-600">{$auth.user.name}</span>
						<button
							on:click={handleLogout}
							class="px-4 py-2 bg-red-500 text-white rounded hover:bg-red-600"
						>
							Sair
						</button>
					</div>
				{:else}
					<a href="/services" class="text-gray-700 hover:text-indigo-600">
						Serviços
					</a>
					<a href="/login" class="text-gray-700 hover:text-indigo-600">
						Entrar
					</a>
					<a
						href="/register"
						class="px-4 py-2 bg-indigo-600 text-white rounded hover:bg-indigo-700"
					>
						Cadastrar
					</a>
				{/if}
			</div>
		</div>
	</div>
</nav>
