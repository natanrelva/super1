<script>
	import { api } from '$lib/api';
	import { auth } from '$lib/stores/auth';
	import { goto } from '$app/navigation';

	let email = '';
	let password = '';
	let error = '';
	let loading = false;

	async function handleLogin() {
		error = '';
		loading = true;

		try {
			const response = await api.post('/auth/login', { email, password });
			auth.login(response.user, response.token);
			
			// Redirect based on role
			if (response.user.role === 'provider') {
				goto('/provider/dashboard');
			} else {
				goto('/services');
			}
		} catch (err) {
			error = err.message;
		} finally {
			loading = false;
		}
	}
</script>

<div class="max-w-md mx-auto px-4 py-12">
	<div class="bg-white rounded-lg shadow-lg p-8">
		<h1 class="text-3xl font-bold text-center mb-8">Entrar</h1>

		{#if error}
			<div class="mb-4 p-3 bg-red-100 text-red-700 rounded">
				{error}
			</div>
		{/if}

		<form on:submit|preventDefault={handleLogin}>
			<div class="mb-4">
				<label for="email" class="block text-sm font-medium text-gray-700 mb-2">
					Email
				</label>
				<input
					id="email"
					type="email"
					bind:value={email}
					required
					class="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
					placeholder="seu@email.com"
				/>
			</div>

			<div class="mb-6">
				<label for="password" class="block text-sm font-medium text-gray-700 mb-2">
					Senha
				</label>
				<input
					id="password"
					type="password"
					bind:value={password}
					required
					class="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
					placeholder="••••••••"
				/>
			</div>

			<button
				type="submit"
				disabled={loading}
				class="w-full py-3 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 disabled:bg-gray-400 font-semibold"
			>
				{loading ? 'Entrando...' : 'Entrar'}
			</button>
		</form>

		<div class="mt-6 text-center">
			<p class="text-gray-600">
				Não tem uma conta?
				<a href="/register" class="text-indigo-600 hover:text-indigo-700 font-semibold">
					Cadastre-se
				</a>
			</p>
		</div>
	</div>
</div>
