using PriceTracker.Domain.Entities;

namespace PriceTracker.Infrastructure.Auth;

public interface IJwtTokenService
{
    string GenerateToken(User user);
}