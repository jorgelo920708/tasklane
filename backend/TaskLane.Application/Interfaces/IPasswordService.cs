namespace TaskLane.Application;

public interface IPasswordService
{
    string Hash(string password);
    bool Verify(string hash, string password);
    void VerifyUnknownAccount(string password);
}
