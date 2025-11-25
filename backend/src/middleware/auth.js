export async function authenticate(request, reply) {
  try {
    await request.jwtVerify();
  } catch (err) {
    reply.code(401).send({ error: 'Unauthorized' });
  }
}

export function requireRole(role) {
  return async function(request, reply) {
    try {
      await request.jwtVerify();
      
      if (request.user.role !== role) {
        return reply.code(403).send({ error: 'Forbidden' });
      }
    } catch (err) {
      reply.code(401).send({ error: 'Unauthorized' });
    }
  };
}
