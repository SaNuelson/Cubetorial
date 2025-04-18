import { THREE } from 'expo-three';
import Cubelet from '@/rubiks/Cubelet';

export enum Face {
    L, R, U, D, F, B
}

export enum FaceColor {
    white,
    yellow,
    red,
    orange,
    green,
    blue
}

export default class Cube333 {
    private size: number; // e.g. 3
    private meshGroup: THREE.Group;

    constructor(size = 3) {
        this.size = size;
        this.meshGroup = new THREE.Group();
        this.buildGeometry();
    }

    private buildGeometry() {
        const offset = - (this.size - 1) / 2;

        // [Right, Left, Top, Bottom, Front, Back]
        // [Blue, Green, Yellow, White, Orange, Red]
        const colors = [0x0000dd, 0x00dd00, 0xdddd00, 0xdddddd, 0xdd6d00, 0xdd0000]
        const colorsHighlight = [0x0000ff, 0x00ff00, 0xffff00, 0xffffff, 0xffa500, 0xff0000]

        for (let x = 0; x < this.size; x++) {
            for (let y = 0; y < this.size; y++) {
                for (let z = 0; z < this.size; z++) {

                    const stickerGeometry = new THREE.BoxGeometry(0.9, 0.9, 0.9);

                    const cubeletColors = [
                        x === this.size - 1 ? colors[0] : 0x000000,
                        x === 0 ? colors[1] : 0x000000,
                        y === this.size - 1 ? colors[2] : 0x000000,
                        y === 0 ? colors[3] : 0x000000,
                        z === this.size - 1 ? colors[4] : 0x000000,
                        z === 0 ? colors[5] : 0x000000,
                    ]

                    const cubeletHighlightedColors = [
                        x === this.size - 1 ? colorsHighlight[0] : 0x000000,
                        x === 0 ? colorsHighlight[1] : 0x000000,
                        y === this.size - 1 ? colorsHighlight[2] : 0x000000,
                        y === 0 ? colorsHighlight[3] : 0x000000,
                        z === this.size - 1 ? colorsHighlight[4] : 0x000000,
                        z === 0 ? colorsHighlight[5] : 0x000000,
                    ]

                    const stickerMesh = new THREE.Mesh(stickerGeometry,
                        cubeletColors.map(color => new THREE.MeshStandardMaterial({color})));

                    stickerMesh.position.set(x + offset, y + offset, z + offset);
                    this.meshGroup.add(stickerMesh);
                }
            }
        }
    }

    rotate(face: Face, direction: 'CW' | 'CCW') {
        // Update `this.stickers` to reflect the rotation
        // Animate or update geometry as needed
    }

    getMesh(): THREE.Group {
        return this.meshGroup;
    }

    getCubelets(): [id: number, mesh: THREE.Object3D][] {
        return this.meshGroup.children.map((m, idx) => [idx, m])
    }

    scramble(moves = 20) {
        // Perform random rotations
    }

    reset() {
        // Return to solved state
    }
}
