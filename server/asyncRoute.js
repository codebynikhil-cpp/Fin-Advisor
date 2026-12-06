
export function asyncRoute(handler) {
  return function asyncRouteMiddleware(req, res, next) {
    Promise.resolve(handler(req, res, next)).catch(next);
  };
}
