import * as THREE from 'three';
import gsap from 'gsap';
import { LANE_WIDTH, TUNNEL_SIZE, GRAVITY } from './Constants.js';

export class Player {
    constructor(scene, sounds) {
        this.scene = scene;
        this.sounds = sounds;
        this.mesh = this.createMesh();
        this.scene.add(this.mesh);

        this.currentLane = 0; // -1, 0, 1
        this.gravityState = 0; // 0: Down, 1: Right, 2: Up, 3: Left
        
        this.isJumping = false;
        this.isSliding = false;
        
        this.speed = 0;
        this.distance = 0;
        
        // Target values for interpolation
        this.targetPos = new THREE.Vector3(0, -TUNNEL_SIZE/2 + 0.5, 0);
        this.targetRotation = new THREE.Quaternion();
        
        this.setupControls();
    }

    createMesh() {
        const group = new THREE.Group();
        
        // Body
        const bodyGeo = new THREE.BoxGeometry(0.6, 1.2, 0.4);
        const bodyMat = new THREE.MeshStandardMaterial({ 
            color: 0x00ffff, 
            emissive: 0x00ffff, 
            emissiveIntensity: 0.5 
        });
        const body = new THREE.Mesh(bodyGeo, bodyMat);
        body.position.y = 0.6;
        group.add(body);

        // Neon visor
        const visorGeo = new THREE.BoxGeometry(0.5, 0.1, 0.1);
        const visorMat = new THREE.MeshBasicMaterial({ color: 0xff00ff });
        const visor = new THREE.Mesh(visorGeo, visorMat);
        visor.position.set(0, 1, 0.2);
        group.add(visor);

        group.position.set(0, -TUNNEL_SIZE/2, 0);
        return group;
    }

    setupControls() {
        window.addEventListener('keydown', (e) => {
            if (e.key === 'ArrowLeft') this.moveLane(-1);
            if (e.key === 'ArrowRight') this.moveLane(1);
            if (e.key === 'ArrowUp') this.jump();
            if (e.key === 'ArrowDown') this.slide();
            if (e.key === ' ') this.flipGravity();
        });
    }

    moveLane(dir) {
        this.currentLane = THREE.MathUtils.clamp(this.currentLane + dir, -1, 1);
        this.updatePosition();
    }

    jump() {
        if (this.isJumping || this.isSliding) return;
        this.isJumping = true;
        this.sounds.playJump();
        
        const jumpHeight = 2.5;
        gsap.to(this.mesh.position, {
            y: this.mesh.position.y + jumpHeight,
            duration: 0.4,
            ease: "power2.out",
            onComplete: () => {
                gsap.to(this.mesh.position, {
                    y: this.mesh.position.y - jumpHeight,
                    duration: 0.4,
                    ease: "power2.in",
                    onComplete: () => this.isJumping = false
                });
            }
        });
    }

    slide() {
        if (this.isJumping || this.isSliding) return;
        this.isSliding = true;
        this.sounds.playSlide();
        
        gsap.to(this.mesh.scale, { y: 0.5, duration: 0.2 });
        gsap.to(this.mesh.position, { y: this.mesh.position.y - 0.3, duration: 0.2 });
        
        setTimeout(() => {
            gsap.to(this.mesh.scale, { y: 1.0, duration: 0.2 });
            gsap.to(this.mesh.position, { y: this.mesh.position.y + 0.3, duration: 0.2 });
            this.isSliding = false;
        }, 800);
    }

    flipGravity() {
        this.gravityState = (this.gravityState + 1) % 4;
        this.updateGravity();
    }

    updateGravity() {
        const rotationZ = (this.gravityState * Math.PI) / 2;
        
        // Animate player rotation
        gsap.to(this.mesh.rotation, {
            z: rotationZ,
            duration: 0.5,
            ease: "back.out(1.7)"
        });

        // Update target position base on gravity
        this.updatePosition();
        
        // Notify engine to tilt camera (handled in main loop)
        window.dispatchEvent(new CustomEvent('gravityChanged', { detail: { state: this.gravityState } }));
    }

    updatePosition() {
        const laneOffset = this.currentLane * LANE_WIDTH;
        const surfaceOffset = -TUNNEL_SIZE/2 + 0.1; // Stick to surface

        let tx = 0, ty = 0;

        switch(this.gravityState) {
            case 0: // Down
                tx = laneOffset;
                ty = surfaceOffset;
                break;
            case 1: // Right (Wall)
                tx = -surfaceOffset;
                ty = laneOffset;
                break;
            case 2: // Up (Ceiling)
                tx = -laneOffset;
                ty = -surfaceOffset;
                break;
            case 3: // Left (Wall)
                tx = surfaceOffset;
                ty = -laneOffset;
                break;
        }

        gsap.to(this.mesh.position, {
            x: tx,
            y: ty,
            duration: 0.3,
            ease: "power2.out"
        });
    }

    update(dt, speed) {
        this.speed = speed;
        this.distance += speed * dt;
        
        // Continuous forward movement is simulated by moving the level tiles
        // but the player can have slight local animations
        this.mesh.position.z = 0; 
    }
}
