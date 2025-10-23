// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {FHE, euint32, externalEuint32} from "@fhevm/solidity/lib/FHE.sol";
import {SepoliaConfig} from "@fhevm/solidity/config/ZamaConfig.sol";

/// @title CarbonCredits — All-in-one FHEVM demo contract for encrypted carbon points
/// @notice Stores per-user encrypted totals and per-entry encrypted points. Frontend decrypts using
///         Zama Relayer SDK flow (EIP-712 signature + userDecrypt), mirroring the official template.
contract CarbonCredits is SepoliaConfig {
    struct Entry {
        address user;
        string activityType; // e.g. WALK, BIKE, RECYCLE
        string metadata; // optional free text (off-chain correlation id, etc.)
        euint32 points; // encrypted points awarded for this entry
        uint256 timestamp;
    }

    /// @dev Encrypted per-user total points
    mapping(address => euint32) private _encryptedTotalByUser;
    /// @dev User activity entries (encrypted points)
    mapping(address => Entry[]) private _entriesByUser;

    event EntryAdded(address indexed user, uint256 indexed index, string activityType);

    /// @notice Return encrypted total for a user (handle)
    function getEncryptedTotal(address user) external view returns (euint32) {
        return _encryptedTotalByUser[user];
    }

    /// @notice Return encrypted points handle for a specific entry
    function getEncryptedEntry(address user, uint256 index) external view returns (euint32) {
        require(index < _entriesByUser[user].length, "Index out of bounds");
        return _entriesByUser[user][index].points;
    }

    /// @notice Return number of entries for a user
    function getEntriesLength(address user) external view returns (uint256) {
        return _entriesByUser[user].length;
    }

    /// @notice Read-only metadata of an entry (without the encrypted value)
    function getEntryMeta(address user, uint256 index)
        external
        view
        returns (string memory activityType, string memory metadata, uint256 timestamp)
    {
        require(index < _entriesByUser[user].length, "Index out of bounds");
        Entry storage e = _entriesByUser[user][index];
        return (e.activityType, e.metadata, e.timestamp);
    }

    /// @notice Add a new activity entry with encrypted points.
    /// @param pointsInput FHE external encrypted 32-bit value (points to add)
    /// @param inputProof Zama input proof for the encrypted value
    /// @param activityType Short label for the activity
    /// @param metadata Optional metadata string
    function addActivity(
        externalEuint32 pointsInput,
        bytes calldata inputProof,
        string calldata activityType,
        string calldata metadata
    ) external {
        // Import encrypted input using FHEVM
        euint32 encPoints = FHE.fromExternal(pointsInput, inputProof);

        // Append entry
        Entry memory e = Entry({
            user: msg.sender,
            activityType: activityType,
            metadata: metadata,
            points: encPoints,
            timestamp: block.timestamp
        });
        _entriesByUser[msg.sender].push(e);

        // Update encrypted total: total = total + encPoints
        euint32 prev = _encryptedTotalByUser[msg.sender];
        euint32 nextTotal = FHE.add(prev, encPoints);
        _encryptedTotalByUser[msg.sender] = nextTotal;

        // Allow decryption for contract (for re-encrypt operations), and the user
        FHE.allowThis(nextTotal);
        FHE.allow(nextTotal, msg.sender);
        FHE.allowThis(encPoints);
        FHE.allow(encPoints, msg.sender);

        emit EntryAdded(msg.sender, _entriesByUser[msg.sender].length - 1, activityType);
    }
}


