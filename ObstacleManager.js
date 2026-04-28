import * as THREE from 'three';
import { TUNNEL_SIZE, LANE_WIDTH, SEGMENT_LENGTH } from './Constants.js';

export class ObstacleManager {
    constructor(scene) {
        this.scene = scene;
        this.obstacles = [];
        this.collectibles = [];
        
        this.geometries = {
            barrier: new THREE.BoxGeometry(LANE_WIDTH * 0.8, 1, 0.5),
            laser: new THREE.BoxGeometry(TUNNEL_SIZE, 0.1, 0.1),
            orb: new THREE.SphereGeometry(0.3, 16, 16)
        };
        
        this.materials = {
            barrier: new THREE.MeshStandardMaterial({ color: 0xff3300, emissive: 0xff3300 }),
            laser: new THREE.MeshBasicMaterial({ color: 0xff0000 }),
            orb: new THREE.MeshBasicMaterial({ color: 0xffff00 })
        };
    }

    spawnObstaclesForSegment(segment) {
        // Randomly decide number of obstacles (1-3)
        const count = Math.floor(Math.random() * 3) + 1;
        
        for (let i = 0; i < count; i++) {
            const type = Math.random() > 0.3 ? 'barrier' : 'laser';
            const gravitySide = Math.floor(Math.random() * 4);
            const lane = Math.floor(Math.random() * 3) - 1;
            
            const obstacle = this.createObstacle(type, gravitySide, lane);
            segment.add(obstacle);
            this.obstacles.push(obstacle);
        }

        // Spawn orbs
        for (let i = 0; i < 5; i++) {
            const orb = this.createObstacle('orb', Math.floor(Math.random() * 4), Math.floor(Math.random() * 3) - 1);
            orb.position.z = (Math.random() - 0.5) * SEGMENT_LENGTH;
            segment.add(orb);
            this.collectibles.push(orb);
        }
    }

    createObstacle(type, side, lane) {
        const mesh = new THREE.Mesh(this.geometries[type], this.materials[type]);
        const offset = TUNNEL_SIZE/2 - 0.5;
        const laneOffset = lane * LANE_WIDTH;

        // Position based on gravity side
        switch(side) {
            case 0: // Down
                mesh.position.set(laneOffset, -offset, 0);
                break;
            case 1: // Right
                mesh.position.set(offset, laneOffset, 0);
                mesh.rotation.z = Math.PI / 2;
                break;
            case 2: // Up
                mesh.position.set(-laneOffset, offset, 0);
                mesh.rotation.z = Math.PI;
                break;
            case 3: // Left
                mesh.position.set(-offset, -laneOffset, 0);
                mesh.rotation.z = -Math.PI / 2;
                break;
        }

        mesh.userData = { type, side, lane };
        return mesh;
    }

    checkCollisions(playerMesh, onHit, onCollect) {
        const playerBox = new THREE.Box3().setFromObject(playerMesh);
        
        // Use a slightly smaller box for more forgiving gameplay
        playerBox.expandByScalar(-0.1);

        // Check Obstacles
        for (let i = this.obstacles.length - 1; i >= 0; i--) {
            const obs = this.obstacles[i];
            const obsBox = new THREE.Box3().setFromObject(obs);
            
            if (playerBox.intersectsBox(obsBox)) {
                onHit(obs);
                return;
            }
        }

        // Check Collectibles
        for (let i = this.collectibles.length - 1; i >= 0; i--) {
            const orb = this.collectibles[i];
            const orbBox = new THREE.Box3().setFromObject(orb);
            
            if (playerBox.intersectsBox(orbBox)) {
                onCollect(orb);
                orb.parent.remove(orb);
                this.collectibles.splice(i, 1);
            }
        }
    }
}
