import * as THREE from 'three';
import { TUNNEL_SIZE, SEGMENT_LENGTH, LANE_WIDTH } from './Constants.js';
import { ObstacleManager } from './ObstacleManager.js';

export class Level {
    constructor(scene) {
        this.scene = scene;
        this.segments = [];
        this.segmentPool = [];
        this.totalSegments = 6;
        this.obstacleManager = new ObstacleManager(scene);
        
        this.init();
    }

    init() {
        for (let i = 0; i < this.totalSegments; i++) {
            this.addSegment(i * SEGMENT_LENGTH);
        }
    }

    createSegmentMesh() {
        const group = new THREE.Group();
        
        // Main tunnel walls
        const geometry = new THREE.BoxGeometry(TUNNEL_SIZE, TUNNEL_SIZE, SEGMENT_LENGTH);
        const material = new THREE.MeshStandardMaterial({
            color: 0x111111,
            side: THREE.BackSide,
            roughness: 0.2,
            metalness: 0.8
        });
        const tunnel = new THREE.Mesh(geometry, material);
        group.add(tunnel);

        // Neon Strips
        const stripGeom = new THREE.PlaneGeometry(0.1, SEGMENT_LENGTH);
        const stripMat = new THREE.MeshBasicMaterial({ color: 0x00ffff });
        
        // Add neon lines on each corner of the tunnel
        const positions = [
            [TUNNEL_SIZE/2 - 0.05, TUNNEL_SIZE/2 - 0.05],
            [-TUNNEL_SIZE/2 + 0.05, TUNNEL_SIZE/2 - 0.05],
            [TUNNEL_SIZE/2 - 0.05, -TUNNEL_SIZE/2 + 0.05],
            [-TUNNEL_SIZE/2 + 0.05, -TUNNEL_SIZE/2 + 0.05]
        ];

        positions.forEach(pos => {
            const strip = new THREE.Mesh(stripGeom, stripMat);
            strip.position.set(pos[0], pos[1], 0);
            strip.rotation.x = -Math.PI / 2;
            group.add(strip);
        });

        // Add some technical details (pipes/boxes)
        for(let i=0; i<5; i++) {
            const detailGeo = new THREE.BoxGeometry(
                Math.random() * 2, 
                0.2, 
                Math.random() * 5
            );
            const detailMat = new THREE.MeshStandardMaterial({ color: 0x222222 });
            const detail = new THREE.Mesh(detailGeo, detailMat);
            
            // Randomly place on one of the 4 walls
            const side = Math.floor(Math.random() * 4);
            const offset = TUNNEL_SIZE/2 - 0.1;
            if(side === 0) detail.position.set(Math.random()*4-2, -offset, Math.random()*SEGMENT_LENGTH - SEGMENT_LENGTH/2);
            if(side === 1) detail.position.set(Math.random()*4-2, offset, Math.random()*SEGMENT_LENGTH - SEGMENT_LENGTH/2);
            if(side === 2) detail.position.set(-offset, Math.random()*4-2, Math.random()*SEGMENT_LENGTH - SEGMENT_LENGTH/2);
            if(side === 3) detail.position.set(offset, Math.random()*4-2, Math.random()*SEGMENT_LENGTH - SEGMENT_LENGTH/2);
            
            group.add(detail);
        }

        return group;
    }

    addSegment(z) {
        const segment = this.createSegmentMesh();
        segment.position.z = -z;
        this.obstacleManager.spawnObstaclesForSegment(segment);
        this.scene.add(segment);
        this.segments.push(segment);
    }

    update(dt, speed, playerZ) {
        this.segments.forEach(seg => {
            seg.position.z += speed * dt;
            
            // If segment is behind the camera, recycle it
            if (seg.position.z > SEGMENT_LENGTH) {
                seg.position.z -= this.totalSegments * SEGMENT_LENGTH;
                this.randomizeObstacles(seg);
            }
        });
    }

    randomizeObstacles(segment) {
        // Clear old obstacles in this segment
        const toRemove = [];
        segment.children.forEach(child => {
            if (child.userData && child.userData.type) {
                toRemove.push(child);
            }
        });
        toRemove.forEach(child => segment.remove(child));
        
        // Remove from manager lists
        this.obstacleManager.obstacles = this.obstacleManager.obstacles.filter(o => !toRemove.includes(o));
        this.obstacleManager.collectibles = this.obstacleManager.collectibles.filter(o => !toRemove.includes(o));

        // Spawn new ones
        this.obstacleManager.spawnObstaclesForSegment(segment);
    }
}
