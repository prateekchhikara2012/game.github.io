import * as THREE from 'three';
import { Engine } from './Engine.js';
import { Player } from './Player.js';
import { Level } from './Level.js';
import { SoundManager } from './SoundManager.js';
import { INITIAL_SPEED, ACCELERATION, MAX_SPEED } from './Constants.js';
import gsap from 'gsap';

class Game {
    constructor() {
        this.engine = new Engine('game-canvas');
        this.sounds = new SoundManager();
        this.player = new Player(this.engine.scene, this.sounds);
        this.level = new Level(this.engine.scene);
        
        this.speed = INITIAL_SPEED;
        this.isRunning = false;
        this.lastTime = 0;
        
        this.initUI();
        this.setupEvents();
        
        // Start animation loop
        requestAnimationFrame((t) => this.tick(t));
    }

    initUI() {
        this.startBtn = document.getElementById('start-btn');
        this.retryBtn = document.getElementById('retry-btn');
        this.hud = document.getElementById('hud');
        this.startScreen = document.getElementById('start-screen');
        this.gameOverScreen = document.getElementById('game-over-screen');
        
        this.startBtn.addEventListener('click', () => this.start());
        this.retryBtn.addEventListener('click', () => location.reload());
    }

    setupEvents() {
        window.addEventListener('gravityChanged', (e) => {
            const state = e.detail.state;
            const rotationZ = -(state * Math.PI) / 2; // Tilt camera opposite to gravity
            
            this.sounds.playGravity();
            
            gsap.to(this.engine.camera.rotation, {
                z: rotationZ,
                duration: 0.8,
                ease: "power2.inOut"
            });
            
            // Update HUD
            const labels = ['DOWN', 'RIGHT', 'UP', 'LEFT'];
            document.getElementById('gravity-val').innerText = labels[state];
        });
    }

    start() {
        this.isRunning = true;
        this.startScreen.classList.add('hidden');
        this.hud.classList.remove('hidden');
        this.player.mesh.visible = true;
    }

    gameOver() {
        if (!this.isRunning) return;
        this.isRunning = false;
        this.sounds.playHit();
        this.hud.classList.add('hidden');
        this.gameOverScreen.classList.remove('hidden');
        document.getElementById('final-dist').innerText = Math.floor(this.player.distance);
    }

    onCollect(item) {
        // Simple collection logic
        this.player.distance += 10; // Bonus distance for collection
        this.sounds.playCollect();
        
        // Show combo or feedback
        const comboDisp = document.getElementById('combo-display');
        comboDisp.classList.remove('hidden');
        setTimeout(() => comboDisp.classList.add('hidden'), 500);
    }

    tick(time) {
        const dt = (time - this.lastTime) / 1000;
        this.lastTime = time;

        if (this.isRunning) {
            // Speed progression
            if (this.speed < MAX_SPEED) {
                this.speed += ACCELERATION * dt;
            }

            this.player.update(dt, this.speed);
            this.level.update(dt, this.speed, this.player.distance);

            // Collision checks
            this.level.obstacleManager.checkCollisions(
                this.player.mesh,
                (hit) => this.gameOver(),
                (collect) => this.onCollect(collect)
            );
            
            // Update HUD
            document.getElementById('distance-val').innerText = `${Math.floor(this.player.distance)}m`;
            document.getElementById('speed-val').innerText = `${Math.floor((this.speed / MAX_SPEED) * 100)}%`;

            // Follow player with camera
            // In an endless runner where player is at Z=0, camera stays static 
            // but we can add slight bobbing or tilt
            this.engine.camera.position.y = THREE.MathUtils.lerp(this.engine.camera.position.y, this.player.mesh.position.y + 2, 0.1);
            this.engine.camera.position.x = THREE.MathUtils.lerp(this.engine.camera.position.x, this.player.mesh.position.x, 0.1);
            this.engine.camera.position.z = 5;
            this.engine.camera.lookAt(this.player.mesh.position.x, this.player.mesh.position.y + 1, -10);
        }

        this.engine.render();
        requestAnimationFrame((t) => this.tick(t));
    }
}

// Initialize game
new Game();
