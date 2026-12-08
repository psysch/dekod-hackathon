// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

/// @title Dekod · registar izdavatelja i opoziva studentskih iskaznica
/// @notice Na lanac idu SAMO: javni ključ (DID) sveučilišta i hashevi opozvanih iskaznica.
///         Nikad ime, JMBAG, datum rođenja ni bilo koji osobni podatak.
/// @dev Deploy na testnet (npr. Base Sepolia / Polygon Amoy) kroz Remix: remix.ethereum.org
contract StudentCredentialRegistry {
    struct Issuer {
        string name;        // "Sveučilište u Mostaru"
        bytes32 keyHash;    // sha256 javnog ključa kojim potpisuje iskaznice
        bool active;
    }

    address public owner;                          // npr. multisig konzorcija sveučilišta
    mapping(string => Issuer) public issuers;      // did => izdavatelj
    mapping(bytes32 => bool) public revoked;       // hash iskaznice => opozvana
    mapping(bytes32 => string) public revokedBy;   // hash iskaznice => did izdavatelja

    event IssuerRegistered(string did, string name, bytes32 keyHash);
    event IssuerKeyRotated(string did, bytes32 newKeyHash);
    event CredentialRevoked(bytes32 indexed credHash, string did);

    // Svaki izdavatelj ima svoju adresu koja smije opozivati samo svoje iskaznice
    mapping(string => address) public issuerAdmin;

    modifier onlyOwner() { require(msg.sender == owner, "samo vlasnik registra"); _; }

    constructor() { owner = msg.sender; }

    function registerIssuer(string calldata did, string calldata name, bytes32 keyHash, address admin) external onlyOwner {
        issuers[did] = Issuer(name, keyHash, true);
        issuerAdmin[did] = admin;
        emit IssuerRegistered(did, name, keyHash);
    }

    function rotateKey(string calldata did, bytes32 newKeyHash) external {
        require(msg.sender == issuerAdmin[did], "nije admin izdavatelja");
        issuers[did].keyHash = newKeyHash;
        emit IssuerKeyRotated(did, newKeyHash);
    }

    function revoke(string calldata did, bytes32 credHash) external {
        require(msg.sender == issuerAdmin[did], "nije admin izdavatelja");
        require(issuers[did].active, "izdavatelj nije aktivan");
        revoked[credHash] = true;
        revokedBy[credHash] = did;
        emit CredentialRevoked(credHash, did);
    }

    /// Provjeritelj (menza, knjižnica, partner) čita besplatno, bez transakcije
    function isValid(string calldata did, bytes32 keyHash, bytes32 credHash) external view returns (bool) {
        Issuer memory i = issuers[did];
        return i.active && i.keyHash == keyHash && !revoked[credHash];
    }
}
